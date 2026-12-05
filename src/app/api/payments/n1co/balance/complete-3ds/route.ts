import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { createN1coCharge, N1coApiError } from '@/lib/n1co/client';
import {
    confirmN1coBalancePayment,
    markN1coBalancePaymentFailed,
    verifyN1coBalanceToken,
} from '@/lib/n1co/balancePayment';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
    try {
        const ip = getClientIp(req);
        const { allowed } = await checkRateLimit(`n1co-balance-3ds:${ip}`, 20, 60_000);
        if (!allowed) {
            return NextResponse.json(
                { success: false, error: 'Demasiadas solicitudes. Intenta en un momento.' },
                { status: 429 }
            );
        }

        const body = await req.json().catch(() => null);
        const challengeToken = typeof body?.challenge_token === 'string' ? body.challenge_token : '';
        const clientAuthId = typeof body?.authentication_id === 'string' ? body.authentication_id.trim() : '';

        const challenge = verifyN1coBalanceToken(challengeToken);
        if (!challenge) {
            return NextResponse.json(
                { success: false, error: 'La sesión de verificación 3DS expiró. Intenta nuevamente.' },
                { status: 400 }
            );
        }

        if (clientAuthId && clientAuthId !== challenge.authenticationId) {
            return NextResponse.json(
                { success: false, error: 'Identificador de autenticación 3DS inválido.' },
                { status: 403 }
            );
        }

        const supabase = createAdminClient();

        const chargeResponse = await createN1coCharge({
            customer: challenge.customer,
            order: {
                id: challenge.chargeReference,
                amount: challenge.amount,
                name: `Abono Pedido #${challenge.orderNumber} - 90+5 Store`,
                description: `Abono/saldo en 90+5 Store (#${challenge.orderNumber})`,
            },
            cardId: challenge.cardId,
            authenticationId: challenge.authenticationId,
            billingInfo: challenge.billingInfo,
        });

        const status = (chargeResponse.status || '').toUpperCase();

        if (status === 'SUCCEEDED') {
            const confirmed = await confirmN1coBalancePayment({
                supabase,
                orderId: challenge.orderId,
                orderNumber: challenge.orderNumber,
                paymentId: challenge.paymentId,
                amountPaid: challenge.amount,
                chargeResponse,
                cardBrand: challenge.cardBrand,
                cardIssuer: challenge.cardIssuer,
            });

            return NextResponse.json({
                success: true,
                status: 'SUCCEEDED',
                order_id: challenge.orderId,
                order_number: challenge.orderNumber,
                amount_paid: challenge.amount,
                ...confirmed,
            });
        }

        const failureMessage =
            chargeResponse.error?.detail ||
            chargeResponse.error?.message ||
            chargeResponse.message ||
            'La verificación 3D Secure no fue aprobada por tu banco.';

        await markN1coBalancePaymentFailed(supabase, challenge.paymentId, failureMessage);

        return NextResponse.json(
            { success: false, status: status || 'FAILED', error: failureMessage },
            { status: 402 }
        );
    } catch (err: unknown) {
        if (err instanceof N1coApiError) {
            console.warn('⚠️ [n1co balance 3DS] Error de pasarela:', { status: err.status, code: err.code, message: err.message });
            return NextResponse.json(
                { success: false, error: err.message },
                { status: err.status >= 400 && err.status < 500 ? err.status : 502 }
            );
        }

        console.error('❌ [n1co balance 3DS] Error inesperado:', err);
        return NextResponse.json(
            { success: false, error: 'Error al confirmar la autenticación 3DS.' },
            { status: 500 }
        );
    }
}
