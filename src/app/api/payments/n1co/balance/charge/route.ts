import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import {
    isN1coConfigured,
    mapHondurasDepartmentCode,
    normalizeHondurasPhone,
} from '@/lib/n1co/config';
import {
    createN1coCharge,
    N1coApiError,
    tokenizeN1coCard,
    type N1coCardInput,
} from '@/lib/n1co/client';
import {
    confirmN1coBalancePayment,
    markN1coBalancePaymentFailed,
    signN1coBalanceToken,
} from '@/lib/n1co/balancePayment';
import { isCardPaymentAvailable } from '@/lib/config/banks.server';
import { resolveDbPaymentType } from '@/lib/payments/paymentType';

export const dynamic = 'force-dynamic';

const FULL_UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VERIFIED_STATUSES = new Set(['verified', 'succeeded', 'completed']);
const MIN_INSTALLMENT_HNL = 50;

function validateCardInput(card: unknown): { valid: true; data: N1coCardInput } | { valid: false; error: string } {
    if (!card || typeof card !== 'object') {
        return { valid: false, error: 'Ingresá los datos de tu tarjeta.' };
    }
    const c = card as Record<string, unknown>;
    const number = typeof c.number === 'string' ? c.number.replace(/\D/g, '') : '';
    const cardHolder = typeof c.cardHolder === 'string' ? c.cardHolder.trim() : '';
    const expirationMonth = typeof c.expirationMonth === 'string' ? c.expirationMonth.replace(/\D/g, '') : '';
    const expirationYear = typeof c.expirationYear === 'string' ? c.expirationYear.replace(/\D/g, '') : '';
    const cvv = typeof c.cvv === 'string' ? c.cvv.replace(/\D/g, '') : '';

    if (number.length < 13 || number.length > 19) {
        return { valid: false, error: 'Número de tarjeta inválido.' };
    }
    if (cardHolder.length < 3) {
        return { valid: false, error: 'Ingresá el nombre del titular de la tarjeta.' };
    }
    const monthNum = parseInt(expirationMonth, 10);
    if (!Number.isFinite(monthNum) || monthNum < 1 || monthNum > 12) {
        return { valid: false, error: 'Mes de expiración inválido.' };
    }
    const fullYear = expirationYear.length === 2 ? 2000 + parseInt(expirationYear, 10) : parseInt(expirationYear, 10);
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    if (!Number.isFinite(fullYear) || fullYear < currentYear || (fullYear === currentYear && monthNum < currentMonth)) {
        return { valid: false, error: 'La tarjeta se encuentra vencida.' };
    }
    if (cvv.length < 3 || cvv.length > 4) {
        return { valid: false, error: 'Código de seguridad (CVV) inválido.' };
    }

    return {
        valid: true,
        data: {
            number,
            cardHolder,
            expirationMonth: String(monthNum).padStart(2, '0'),
            expirationYear: String(fullYear),
            cvv,
            singleUse: true,
        },
    };
}

export async function POST(req: NextRequest) {
    try {
        if (!isN1coConfigured() || !(await isCardPaymentAvailable())) {
            return NextResponse.json(
                { success: false, error: 'El pago con tarjeta no está disponible en este momento.' },
                { status: 503 }
            );
        }

        const ip = getClientIp(req);
        const { allowed } = await checkRateLimit(`n1co-balance-charge:${ip}`, 15, 60_000);
        if (!allowed) {
            return NextResponse.json(
                { success: false, error: 'Demasiadas solicitudes. Intentá en un momento.' },
                { status: 429 }
            );
        }

        const body = await req.json().catch(() => null);
        if (!body) {
            return NextResponse.json({ success: false, error: 'Solicitud inválida.' }, { status: 400 });
        }

        const rawOrderId = typeof body.orderId === 'string' ? body.orderId.trim() : '';
        if (!FULL_UUID_REGEX.test(rawOrderId)) {
            return NextResponse.json({ success: false, error: 'Identificador de pedido inválido.' }, { status: 400 });
        }

        const cardValidation = validateCardInput(body.card);
        if (cardValidation.valid === false) {
            return NextResponse.json({ success: false, error: cardValidation.error }, { status: 400 });
        }

        const supabase = createAdminClient();

        const { data: order, error: orderError } = await supabase
            .from('orders')
            .select('id, status, total_amount, customer_name, customer_email, customer_phone, shipping_department, payments:payments!payments_order_id_fkey(amount, status)')
            .eq('id', rawOrderId)
            .is('archived_at', null)
            .maybeSingle();

        if (orderError || !order) {
            return NextResponse.json({ success: false, error: 'Pedido no encontrado.' }, { status: 404 });
        }

        if (order.status === 'Cancelled' || order.status === 'cancelled') {
            return NextResponse.json({ success: false, error: 'Este pedido fue cancelado.' }, { status: 409 });
        }

        const payments = Array.isArray(order.payments) ? order.payments : [];
        const verifiedPaidSum = Math.round(
            payments
                .filter((p: { status?: string | null }) => p.status && VERIFIED_STATUSES.has(p.status))
                .reduce((sum: number, p: { amount?: number | null }) => sum + (Number(p.amount) || 0), 0) * 100
        ) / 100;

        const totalAmount = Number(order.total_amount) || 0;
        const remainingBalance = Math.max(0, Math.round((totalAmount - verifiedPaidSum) * 100) / 100);

        if (remainingBalance <= 0.01) {
            return NextResponse.json(
                { success: false, error: 'Este pedido ya se encuentra 100% saldado.' },
                { status: 409 }
            );
        }

        // Validar monto a abonar/saldar (siempre acotado por el saldo real en Supabase)
        const requestedAmount = Number(body.amount);
        const minAllowed = Math.min(MIN_INSTALLMENT_HNL, remainingBalance);

        if (!Number.isFinite(requestedAmount) || requestedAmount <= 0) {
            return NextResponse.json({ success: false, error: 'Ingresá un monto válido para abonar.' }, { status: 400 });
        }

        if (requestedAmount < minAllowed - 0.01) {
            return NextResponse.json(
                { success: false, error: `El abono mínimo con tarjeta es L ${minAllowed.toLocaleString('es-HN')}.` },
                { status: 400 }
            );
        }

        if (requestedAmount > remainingBalance + 0.01) {
            return NextResponse.json(
                { success: false, error: `El monto no puede superar el saldo pendiente (L ${remainingBalance.toLocaleString('es-HN')}).` },
                { status: 400 }
            );
        }

        const chargeAmount = Math.min(remainingBalance, Math.round(requestedAmount * 100) / 100);
        const isFullSettlement = Math.abs(remainingBalance - chargeAmount) <= 0.01;
        const orderNumber = order.id.slice(0, 8).toUpperCase();
        const chargeReference = `${orderNumber}-AB${Date.now().toString().slice(-5)}`;

        const n1coCustomer = {
            id: (order.customer_email || order.id).toLowerCase().trim().slice(0, 64),
            name: (order.customer_name || 'Cliente 90+5').trim().slice(0, 100),
            email: (order.customer_email || 'cliente@90mas5.store').toLowerCase().trim(),
            phoneNumber: normalizeHondurasPhone(order.customer_phone),
        };

        const billingInfo = {
            countryCode: 'HN',
            stateCode: mapHondurasDepartmentCode(order.shipping_department),
            zipCode: '11101',
        };

        // 1. Tokenizar tarjeta antes de insertar fila de pago
        const tokenized = await tokenizeN1coCard({
            customer: n1coCustomer,
            card: cardValidation.data,
        });

        const cardId = tokenized.id!;
        const cardBrand = tokenized.bin?.brand || null;
        const cardIssuer = tokenized.bin?.issuerName || null;

        // 2. Registrar fila de pago pendiente en Supabase (enum `payment_type`: 'deposit' | 'final')
        const paymentType = resolveDbPaymentType({ isFullSettlement });

        const { data: insertedPayment, error: insertError } = await supabase
            .from('payments')
            .insert({
                order_id: order.id,
                amount: chargeAmount,
                type: paymentType,
                status: 'pending',
                provider: 'n1co',
                method: 'tarjeta',
                notes: `${isFullSettlement ? 'Liquidación de saldo' : 'Abono parcial'} con Tarjeta vía n1co. En proceso de autorización.`,
            })
            .select('id')
            .single();

        if (insertError || !insertedPayment?.id) {
            console.error('❌ [n1co balance] Error registrando pago pendiente:', insertError);
            return NextResponse.json(
                { success: false, error: 'Error al registrar el intento de pago.' },
                { status: 500 }
            );
        }

        const paymentId = insertedPayment.id;

        // 3. Ejecutar cobro en n1co
        const chargeResponse = await createN1coCharge({
            customer: n1coCustomer,
            order: {
                id: chargeReference,
                amount: chargeAmount,
                name: `${isFullSettlement ? 'Saldo' : 'Abono'} Pedido #${orderNumber} - 90+5 Store`,
                description: `${isFullSettlement ? 'Liquidación de saldo pendiente' : 'Abono parcial'} en 90+5 Store`,
            },
            cardId,
            authenticationId: null,
            billingInfo,
        });

        const status = (chargeResponse.status || '').toUpperCase();

        if (status === 'SUCCEEDED') {
            const confirmed = await confirmN1coBalancePayment({
                supabase,
                orderId: order.id,
                orderNumber,
                paymentId,
                amountPaid: chargeAmount,
                chargeResponse,
                cardBrand,
                cardIssuer,
            });

            return NextResponse.json({
                success: true,
                status: 'SUCCEEDED',
                order_id: order.id,
                order_number: orderNumber,
                amount_paid: chargeAmount,
                ...confirmed,
            });
        }

        if (status === 'AUTHENTICATION_REQUIRED' && chargeResponse.authentication?.url && chargeResponse.authentication?.id) {
            const challengeToken = signN1coBalanceToken({
                orderId: order.id,
                orderNumber,
                paymentId,
                chargeReference,
                cardId,
                authenticationId: chargeResponse.authentication.id,
                amount: chargeAmount,
                customer: n1coCustomer,
                billingInfo,
                cardBrand,
                cardIssuer,
            });

            return NextResponse.json({
                success: true,
                status: 'AUTHENTICATION_REQUIRED',
                order_id: order.id,
                order_number: orderNumber,
                amount_paid: chargeAmount,
                authentication: {
                    id: chargeResponse.authentication.id,
                    url: chargeResponse.authentication.url,
                },
                challenge_token: challengeToken,
            });
        }

        const failureMessage =
            chargeResponse.error?.detail ||
            chargeResponse.error?.message ||
            chargeResponse.message ||
            'El cobro fue rechazado por el banco emisor. Intentá con otra tarjeta.';

        await markN1coBalancePaymentFailed(supabase, paymentId, failureMessage);

        return NextResponse.json(
            { success: false, status: status || 'FAILED', error: failureMessage },
            { status: 402 }
        );
    } catch (err: unknown) {
        if (err instanceof N1coApiError) {
            console.warn('⚠️ [n1co balance] Error de pasarela:', { status: err.status, code: err.code, message: err.message });
            return NextResponse.json(
                { success: false, error: err.message },
                { status: err.status >= 400 && err.status < 500 ? err.status : 502 }
            );
        }

        console.error('❌ [n1co balance] Error inesperado:', err);
        return NextResponse.json(
            { success: false, error: 'Error al procesar el pago con tarjeta.' },
            { status: 500 }
        );
    }
}
