import type { SupabaseClient } from '@supabase/supabase-js';
import type { N1coChargeResponse } from './client';

const INITIAL_ORDER_STATUS = 'pending_payment_50';

export interface ConfirmN1coPaymentParams {
    supabase: SupabaseClient;
    orderId: string;
    orderNumber: string;
    chargeResponse: N1coChargeResponse;
    paymentType: 'deposit' | 'full';
    cardBrand?: string | null;
    cardIssuer?: string | null;
}

export async function confirmN1coOrderPayment({
    supabase,
    orderId,
    orderNumber,
    chargeResponse,
    paymentType,
    cardBrand,
    cardIssuer,
}: ConfirmN1coPaymentParams): Promise<{ authorizationCode: string }> {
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

    const paymentScope = paymentType === 'full' ? '100% Total' : '50% Anticipo';
    const paymentNotes = cardDetails
        ? `Pago en línea con Tarjeta vía n1co (${paymentScope} · ${cardDetails} | Auth: ${authCode})`
        : `Pago en línea completado con n1co (${paymentScope} | Auth: ${authCode})`;

    const { data: updatedRows, error: updateOrderErr } = await supabase
        .from('orders')
        .update({ status: 'deposit_paid' })
        .eq('id', orderId)
        .eq('status', INITIAL_ORDER_STATUS)
        .select('id, customer_name, customer_email');

    if (updateOrderErr) {
        console.error('❌ [n1co] Error actualizando estado de orden:', updateOrderErr);
    }

    const { error: updatePaymentErr } = await supabase
        .from('payments')
        .update({
            status: 'verified',
            notes: paymentNotes,
            provider_payment_intent_id: authCode,
            verified_at: new Date().toISOString(),
            verified_by: 'n1co EPay v3',
        })
        .eq('order_id', orderId)
        .eq('provider', 'n1co');

    if (updatePaymentErr) {
        console.warn('⚠️ [n1co] Aviso actualizando registro de pago:', updatePaymentErr);
    }

    const updated = updatedRows?.[0];
    if (updated?.customer_email) {
        try {
            const { sendOrderStatusUpdateEmail } = await import('@/lib/email');
            await sendOrderStatusUpdateEmail({
                customerName: updated.customer_name,
                customerEmail: updated.customer_email,
                orderId,
                status: 'deposit_paid',
            });
        } catch (emailErr) {
            console.warn('⚠️ [n1co] Error enviando correo de confirmación:', emailErr);
        }
    }

    console.info(`✅ [n1co] Orden #${orderNumber} pagada y confirmada (Auth: ${authCode}).`);
    return { authorizationCode: authCode };
}

export async function markN1coOrderPaymentFailed(
    supabase: SupabaseClient,
    orderId: string,
    reason: string
): Promise<void> {
    try {
        await supabase
            .from('payments')
            .update({
                status: 'rejected',
                notes: `Cobro con tarjeta vía n1co rechazado: ${reason.slice(0, 240)}`,
            })
            .eq('order_id', orderId)
            .eq('provider', 'n1co')
            .eq('status', 'pending');
    } catch (err) {
        console.warn('⚠️ [n1co] No se pudo marcar el pago como rechazado:', err);
    }
}
