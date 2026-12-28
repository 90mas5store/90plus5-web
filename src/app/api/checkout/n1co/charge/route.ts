import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { quoteOrder, calcShippingCost } from '@/lib/config/orderPolicy';
import { requireOrderPolicy } from '@/lib/orderPolicySettings';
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
import { signN1coChallengeToken } from '@/lib/n1co/challengeToken';
import {
    confirmN1coOrderPayment,
    markN1coOrderPaymentFailed,
} from '@/lib/n1co/confirmOrder';
import { isCardPaymentAvailable } from '@/lib/config/banks.server';
import { resolveDbPaymentType } from '@/lib/payments/paymentType';
import { parseOrderPayload } from '@/lib/orders/parseOrderPayload';
import { OrderItemsError, priceOrderItems } from '@/lib/orders/priceOrderItems';
import { resolveDiscount } from '@/lib/orders/resolveDiscount';

export const dynamic = 'force-dynamic';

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
        const { allowed } = await checkRateLimit(`n1co-charge:${ip}`, 15, 60_000);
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

        const { card, paymentType = 'deposit' } = body;
        const normalizedPaymentType: 'deposit' | 'full' = paymentType === 'full' ? 'full' : 'deposit';

        const parsedOrder = parseOrderPayload(body.orderPayload);
        if (parsedOrder.success === false) {
            return NextResponse.json(
                { success: false, error: `Datos de pedido inválidos: ${parsedOrder.details}` },
                { status: 400 }
            );
        }
        const orderPayload = parsedOrder.data;

        const cardValidation = validateCardInput(card);
        if (cardValidation.valid === false) {
            return NextResponse.json({ success: false, error: cardValidation.error }, { status: 400 });
        }

        const supabase = createAdminClient();

        // 1. Precios reales y pertenencia/actividad de producto y variante desde la BD (nunca del cliente)
        const { items: secureItems, products: dbProducts, subtotal: calculatedSubtotal } =
            await priceOrderItems(supabase, orderPayload.items);

        // 2. Validar cupón de descuento si aplica
        const { amount: discountAmount, codeId: discountCodeId } = await resolveDiscount(supabase, {
            code: orderPayload.discount_code,
            email: orderPayload.customer_email,
            items: secureItems,
            products: dbProducts,
            forOrder: true,
        });

        const policy = await requireOrderPolicy();
        const shippingCost = calcShippingCost(
            orderPayload.shipping_department ?? '',
            orderPayload.shipping_municipality ?? '',
            policy
        );
        const { total: totalAmount, deposit: depositAmount } = quoteOrder(
            { subtotal: calculatedSubtotal, discount: discountAmount, shipping: shippingCost },
            policy
        );
        const chargeAmount = Math.round((normalizedPaymentType === 'full' ? totalAmount : depositAmount) * 100) / 100;

        if (chargeAmount <= 0) {
            return NextResponse.json({ success: false, error: 'Monto de orden inválido.' }, { status: 400 });
        }

        const n1coCustomer = {
            id: String(orderPayload.customer_email).toLowerCase().trim().slice(0, 64),
            name: String(orderPayload.customer_name).trim().slice(0, 100),
            email: String(orderPayload.customer_email).toLowerCase().trim(),
            phoneNumber: normalizeHondurasPhone(orderPayload.customer_phone),
        };

        const billingInfo = {
            countryCode: 'HN',
            stateCode: mapHondurasDepartmentCode(orderPayload.shipping_department),
            zipCode: '11101',
        };

        // 3. Tokenizar tarjeta en n1co ANTES de crear la orden (evita órdenes huérfanas si la tarjeta es inválida)
        const tokenized = await tokenizeN1coCard({
            customer: n1coCustomer,
            card: cardValidation.data,
        });

        const cardId = tokenized.id!;
        const cardBrand = tokenized.bin?.brand || null;
        const cardIssuer = tokenized.bin?.issuerName || null;

        // 4. Registrar orden atómicamente en Supabase
        const cleanUUID = (id: string | null | undefined) => (!id || id.trim() === '' ? null : id);

        const rpcOrderData = {
            subtotal: calculatedSubtotal,
            deposit_amount: depositAmount,
            total_amount: totalAmount,
            discount_amount: discountAmount,
            idempotency_key: `n1co_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
            customer_name: orderPayload.customer_name,
            customer_email: orderPayload.customer_email,
            customer_phone: orderPayload.customer_phone,
            shipping_department: orderPayload.shipping_department,
            shipping_municipality: orderPayload.shipping_municipality,
            shipping_address: orderPayload.shipping_address,
        };

        const rpcItems = secureItems.map((item) => ({
            product_id: cleanUUID(item.product_id),
            variant_id: cleanUUID(item.variant_id),
            size_id: cleanUUID(item.size_id),
            patch_id: cleanUUID(item.patch_id),
            quantity: item.quantity,
            unit_price: item.unit_price,
            personalization_type: item.personalization_type || 'none',
            player_id: cleanUUID(item.player_id),
            custom_number: item.custom_number ? String(item.custom_number) : null,
            custom_name: item.custom_name ? String(item.custom_name).trim() : null,
        }));

        const rpcPayment = {
            amount: chargeAmount,
            type: resolveDbPaymentType({ isFullSettlement: normalizedPaymentType === 'full' }),
            status: 'pending',
            provider: 'n1co',
            method: 'tarjeta',
            notes: `Cobro en línea con Tarjeta vía n1co (${normalizedPaymentType === 'full' ? '100% Total' : `${policy.depositPercent}% Anticipo`}). En proceso de autorización.`,
        };

        const { data: rpcResult, error: rpcError } = await supabase.rpc('create_order_atomic', {
            p_order: rpcOrderData,
            p_items: rpcItems,
            p_payment: rpcPayment,
            p_discount_code_id: discountCodeId,
            p_discount_amount: discountAmount,
            p_customer_email: n1coCustomer.email,
        });

        if (rpcError || !rpcResult) {
            console.error('❌ [n1co charge] Error en create_order_atomic:', rpcError);
            return NextResponse.json(
                { success: false, error: 'Error al registrar el pedido en la base de datos.' },
                { status: 500 }
            );
        }

        const orderId: string = rpcResult.order_id;
        const orderNumber: string = rpcResult.order_number || orderId.slice(0, 8).toUpperCase();

        // 5. Ejecutar intento de cobro en n1co (/api/v3/Charges)
        const chargeResponse = await createN1coCharge({
            customer: n1coCustomer,
            order: {
                id: orderNumber,
                amount: chargeAmount,
                name: `Pedido #${orderNumber} - 90+5 Store`,
                description: `Compra en 90+5 Store (${normalizedPaymentType === 'full' ? 'Pago Total' : `Anticipo ${policy.depositPercent}%`})`,
            },
            cardId,
            authenticationId: null,
            billingInfo,
        });

        const status = (chargeResponse.status || '').toUpperCase();

        if (status === 'SUCCEEDED') {
            const { authorizationCode } = await confirmN1coOrderPayment({
                supabase,
                orderId,
                orderNumber,
                chargeResponse,
                paymentType: normalizedPaymentType,
                cardBrand,
                cardIssuer,
            });

            return NextResponse.json({
                success: true,
                status: 'SUCCEEDED',
                order_id: orderId,
                order_number: orderNumber,
                total: totalAmount,
                deposit: chargeAmount,
                shipping: shippingCost,
                authorization_code: authorizationCode,
            });
        }

        if (status === 'AUTHENTICATION_REQUIRED' && chargeResponse.authentication?.url && chargeResponse.authentication?.id) {
            const challengeToken = signN1coChallengeToken({
                orderId,
                orderNumber,
                cardId,
                authenticationId: chargeResponse.authentication.id,
                amount: chargeAmount,
                total: totalAmount,
                shipping: shippingCost,
                paymentType: normalizedPaymentType,
                customer: n1coCustomer,
                billingInfo,
                cardBrand,
                cardIssuer,
            });

            return NextResponse.json({
                success: true,
                status: 'AUTHENTICATION_REQUIRED',
                order_id: orderId,
                order_number: orderNumber,
                total: totalAmount,
                deposit: chargeAmount,
                shipping: shippingCost,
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
            'El cobro fue rechazado por el banco emisor. Verificá tu tarjeta o intentá con otra.';

        await markN1coOrderPaymentFailed(supabase, orderId, failureMessage);

        return NextResponse.json(
            {
                success: false,
                status: status || 'FAILED',
                error: failureMessage,
            },
            { status: 402 }
        );
    } catch (err: unknown) {
        if (err instanceof OrderItemsError) {
            return NextResponse.json({ success: false, error: err.message }, { status: err.status });
        }

        if (err instanceof N1coApiError) {
            console.warn('⚠️ [n1co charge] Error de pasarela:', { status: err.status, code: err.code, message: err.message });
            return NextResponse.json(
                { success: false, error: err.message },
                { status: err.status >= 400 && err.status < 500 ? err.status : 502 }
            );
        }

        console.error('❌ [n1co charge] Error inesperado:', err);
        return NextResponse.json(
            { success: false, error: err instanceof Error ? err.message : 'Error al procesar el pago con tarjeta.' },
            { status: 500 }
        );
    }
}
