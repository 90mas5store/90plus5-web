import { createHmac, timingSafeEqual } from 'crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getN1coConfig } from './config';
import type { N1coBillingInfo, N1coChargeResponse, N1coCustomer } from './client';
import { calcDeposit } from '@/lib/config/orderPolicy';
import { getOrderPolicy } from '@/lib/orderPolicySettings';

export interface N1coBalanceChallengePayload {
    orderId: string;
    orderNumber: string;
    paymentId: string;
    chargeReference: string;
    cardId: string;
    authenticationId: string;
    amount: number;
    customer: N1coCustomer;
    billingInfo: N1coBillingInfo;
    cardBrand?: string | null;
    cardIssuer?: string | null;
    exp: number;
}

const BALANCE_CHALLENGE_TTL_MS = 15 * 60 * 1000;
const VERIFIED_STATUSES = new Set(['verified', 'succeeded', 'completed']);

function getBalanceSigningSecret(): string {
    const cfg = getN1coConfig();
    if (!cfg.clientSecret) {
        throw new Error('N1CO_CLIENT_SECRET is required for signing balance 3DS tokens');
    }
    return `n1co-balance-3ds:${cfg.clientSecret}`;
}

export function signN1coBalanceToken(
    payload: Omit<N1coBalanceChallengePayload, 'exp'>,
    ttlMs = BALANCE_CHALLENGE_TTL_MS
): string {
    const fullPayload: N1coBalanceChallengePayload = {
        ...payload,
        exp: Date.now() + ttlMs,
    };
    const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
    const sig = createHmac('sha256', getBalanceSigningSecret()).update(encoded).digest('base64url');
    return `${encoded}.${sig}`;
}

export function verifyN1coBalanceToken(token: string): N1coBalanceChallengePayload | null {
    if (typeof token !== 'string' || !token.includes('.')) return null;
    const parts = token.split('.');
    if (parts.length !== 2) return null;

    const [encoded, providedSig] = parts;
    if (!encoded || !providedSig) return null;

    try {
        const expectedSig = createHmac('sha256', getBalanceSigningSecret()).update(encoded).digest('base64url');
        const expectedBuf = Buffer.from(expectedSig, 'utf8');
        const providedBuf = Buffer.from(providedSig, 'utf8');

        if (expectedBuf.length !== providedBuf.length || !timingSafeEqual(expectedBuf, providedBuf)) {
            return null;
        }

        const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as N1coBalanceChallengePayload;
        if (!parsed || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
            return null;
        }
        if (!parsed.orderId || !parsed.paymentId || !parsed.cardId || !parsed.authenticationId) {
            return null;
        }
        return parsed;
    } catch {
        return null;
    }
}

const STATUS_LABELS: Record<string, string> = {
    pending_payment_50: 'Por verificar',
    deposit_paid: 'Anticipo confirmado',
    processing: 'En proveedor',
    in_transit: 'En tránsito',
    shipped_to_hn: 'En tránsito',
    ready_for_delivery: 'Listo para entrega',
    pending_second_payment: 'Pendiente saldo',
    shipped_to_costumer: 'Enviado al cliente',
    completed: 'Entregado',
};

export async function confirmN1coBalancePayment(params: {
    supabase: SupabaseClient;
    orderId: string;
    orderNumber: string;
    paymentId: string;
    amountPaid: number;
    chargeResponse: N1coChargeResponse;
    cardBrand?: string | null;
    cardIssuer?: string | null;
}): Promise<{
    authorizationCode: string;
    totalAmount: number;
    totalPaid: number;
    remainingBalance: number;
    status: string;
}> {
    const { supabase, orderId, orderNumber, paymentId, amountPaid, chargeResponse, cardBrand, cardIssuer } = params;

    const authCode =
        chargeResponse.order?.authorizationCode ||
        chargeResponse.order?.id ||
        'APROBADO';

    const cardDetails = [
        cardBrand ? `Red: ${cardBrand.toUpperCase()}` : null,
        cardIssuer ? `Emisor: ${cardIssuer}` : null,
        chargeResponse.order?.currency ? `Moneda: ${chargeResponse.order.currency}` : null,
    ]
        .filter(Boolean)
        .join(' · ');

    const paymentNotes = cardDetails
        ? `Abono/saldo en línea con Tarjeta vía n1co (${cardDetails} | Auth: ${authCode})`
        : `Abono/saldo en línea con Tarjeta vía n1co (Auth: ${authCode})`;

    // 1. Marcar el pago específico como verificado (idempotente)
    await supabase
        .from('payments')
        .update({
            status: 'verified',
            notes: paymentNotes,
            provider_payment_intent_id: authCode,
            verified_at: new Date().toISOString(),
            verified_by: 'n1co EPay v3',
        })
        .eq('id', paymentId)
        .eq('order_id', orderId);

    // 2. Recalcular totales reales desde Supabase
    const { data: order } = await supabase
        .from('orders')
        .select('id, status, total_amount, deposit_amount, customer_name, customer_email, payments:payments!payments_order_id_fkey(amount, status)')
        .eq('id', orderId)
        .single();

    const totalAmount = Number(order?.total_amount) || 0;
    const depositAmount = Number(order?.deposit_amount) || calcDeposit(totalAmount, await getOrderPolicy());
    const allPayments = Array.isArray(order?.payments) ? order.payments : [];
    const totalPaid = Math.round(
        allPayments
            .filter((p: { status?: string | null }) => p.status && VERIFIED_STATUSES.has(p.status))
            .reduce((sum: number, p: { amount?: number | null }) => sum + (Number(p.amount) || 0), 0) * 100
    ) / 100;
    const remainingBalance = Math.max(0, Math.round((totalAmount - totalPaid) * 100) / 100);

    let currentStatus = order?.status || 'deposit_paid';

    // 3. Si seguía esperando el anticipo y ya lo completó, avanzar automáticamente a deposit_paid
    if (currentStatus === 'pending_payment_50' && totalPaid >= depositAmount - 0.01) {
        const { data: updatedRows } = await supabase
            .from('orders')
            .update({ status: 'deposit_paid' })
            .eq('id', orderId)
            .eq('status', 'pending_payment_50')
            .select('status');
        if (updatedRows && updatedRows.length > 0) {
            currentStatus = 'deposit_paid';
        }
    }

    // 4. Notificar al cliente por correo con su nuevo saldo
    if (order?.customer_email) {
        try {
            const { sendPaymentReceivedEmail } = await import('@/lib/email');
            await sendPaymentReceivedEmail({
                customerName: order.customer_name || 'Cliente',
                customerEmail: order.customer_email,
                orderId,
                amountPaid,
                totalAmount,
                totalPaid,
                remainingBalance,
                currentStatusLabel: STATUS_LABELS[currentStatus] || currentStatus,
                paymentMethod: cardBrand ? `Tarjeta ${cardBrand.toUpperCase()}` : 'Tarjeta de crédito / débito',
                paymentReference: authCode,
            });
        } catch (emailErr) {
            console.warn('⚠️ [n1co balance] Error enviando correo de confirmación de abono:', emailErr);
        }
    }

    console.info(`✅ [n1co balance] Abono de L ${amountPaid} confirmado para #${orderNumber} (Saldo restante: L ${remainingBalance}).`);
    return {
        authorizationCode: authCode,
        totalAmount,
        totalPaid,
        remainingBalance,
        status: currentStatus,
    };
}

export async function markN1coBalancePaymentFailed(
    supabase: SupabaseClient,
    paymentId: string,
    reason: string
): Promise<void> {
    try {
        await supabase
            .from('payments')
            .update({
                status: 'rejected',
                notes: `Abono con tarjeta vía n1co rechazado: ${reason.slice(0, 240)}`,
            })
            .eq('id', paymentId)
            .eq('status', 'pending');
    } catch (err) {
        console.warn('⚠️ [n1co balance] Error marcando pago fallido:', err);
    }
}
