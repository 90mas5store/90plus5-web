'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { revalidatePath } from 'next/cache'
import { checkRateLimit } from '@/lib/rateLimit'
import { registerPaymentSchema, updateOrderItemPriceSchema, updateOrderShippingCostSchema } from '@/lib/validations'
import { resolveDbPaymentType } from '@/lib/payments/paymentType'
import { getVariantCost, VARIANT_COST_SELECT } from '@/lib/catalog/variantCost'

// Estados válidos en el sistema (incluyendo legacy para compatibilidad)
const ALLOWED_STATUSES = [
    'pending_payment_50', 'deposit_paid',
    'processing', 'in_transit',
    'ready_for_delivery', 'pending_second_payment', 'shipped_to_costumer',
    'completed', 'cancelled',
    // Legacy (soporte hacia atrás)
    'shipped_to_hn', 'paid_full', 'payment_verified', 'in_customs',
    // Mantener compatibilidad con el casing anterior por si hay datos existentes
    'Cancelled'
];

const SEQUENCE = [
    'pending_payment_50',
    'deposit_paid',
    'processing',
    'in_transit',
    'ready_for_delivery',
    'pending_second_payment',
    'shipped_to_costumer',
    'completed'
];

/** Normaliza estados legacy al equivalente actual */
function normalizeStatus(status: string): string {
    if (status === 'shipped_to_hn') return 'in_transit';
    if (status === 'paid_full') return 'completed';
    if (status === 'payment_verified') return 'deposit_paid';
    return status;
}

const VERIFIED_PAYMENT_STATUSES = new Set(['verified', 'succeeded', 'completed']);

function getOrderStatusReadableLabel(status: string): string {
    const labels: Record<string, string> = {
        pending_payment_50: 'Por verificar',
        deposit_paid: 'Anticipo confirmado',
        payment_verified: 'Anticipo confirmado',
        processing: 'En proveedor',
        in_transit: 'En tránsito',
        shipped_to_hn: 'En tránsito',
        in_customs: 'En aduana',
        ready_for_delivery: 'Listo para entrega',
        pending_second_payment: 'Pendiente saldo 50%',
        shipped_to_costumer: 'Enviado al cliente',
        completed: 'Entregado',
        paid_full: 'Entregado',
        Cancelled: 'Cancelado',
        cancelled: 'Cancelado',
    };
    return labels[status] || status;
}

function revalidateOrderFinancialPaths(orderId: string) {
    revalidatePath('/admin/orders');
    revalidatePath(`/admin/orders/${orderId}`);
    revalidatePath('/admin/contabilidad');
    revalidatePath('/admin/analiticas');
    revalidatePath('/admin');
}

export async function updateOrderStatus(orderId: string, newStatus: string, notes?: string, skipRateLimit = false) {
    try {
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (!uuidRegex.test(orderId)) {
            return { success: false, error: 'ID de pedido inválido' };
        }

        // 🔐 Validar sesión con cliente anon (respeta cookies de sesión)
        const authClient = await createClient()
        const { data: { user }, error: authError } = await authClient.auth.getUser()
        if (authError || !user) {
            return { success: false, error: 'Unauthorized' }
        }

        // Cliente admin para todas las operaciones DB (bypasa RLS)
        const supabase = createAdminClient()

        // 🛡️ Rate limit — máximo 20 cambios de estado por orden por minuto
        // Se puede omitir cuando se llama desde registerPaymentAction (flujo de pago)
        if (!skipRateLimit) {
            const { allowed } = await checkRateLimit(`order-status:${orderId}`, 20, 60_000);
            if (!allowed) {
                return { success: false, error: 'Demasiados cambios de estado para esta orden. Espera un momento.' }
            }
        }

        // 🛡️ Validar que el nuevo estado sea un valor permitido
        if (!ALLOWED_STATUSES.includes(newStatus)) {
            return { success: false, error: 'Estado inválido' }
        }

        // Validar orden estricto de pasos
        let currentOrder: {
            status: string;
            total_amount: number | null;
            fulfillment_type?: string | null;
            payments?: { amount?: number | null; status?: string | null }[] | null;
        } | null = null;

        const { data: orderWithMeta, error: metaErr } = await supabase
            .from('orders')
            .select('status, total_amount, fulfillment_type, payments(amount, status)')
            .eq('id', orderId)
            .single();

        if (metaErr && (metaErr.code === '42703' || metaErr.message?.includes('does not exist'))) {
            const { data: legacyOrder } = await supabase
                .from('orders')
                .select('status, total_amount, payments(amount, status)')
                .eq('id', orderId)
                .single();
            currentOrder = legacyOrder;
        } else {
            currentOrder = orderWithMeta;
        }

        if (currentOrder) {
            const normalizedCurrent = normalizeStatus(currentOrder.status);
            const normalizedNew = normalizeStatus(newStatus);

            const currentIndex = SEQUENCE.indexOf(normalizedCurrent);
            const newIndex = SEQUENCE.indexOf(normalizedNew);

            // Calcular total pagado y verificado
            const payments = Array.isArray(currentOrder.payments) ? currentOrder.payments : [];
            const verifiedPaidSum = payments
                .filter((p: any) => p.status === 'verified' || p.status === 'succeeded' || p.status === 'completed')
                .reduce((sum: number, p: any) => sum + (Number(p.amount) || 0), 0);
            const totalAmount = Number(currentOrder.total_amount) || 0;
            const remainingBalance = Math.max(0, totalAmount - verifiedPaidSum);
            const isFullyPaid = remainingBalance <= 0.01;
            const isImmediate = currentOrder.fulfillment_type === 'inmediata';

            // Exención: Si está 100% pagada o es entrega inmediata, saltar 'pending_second_payment'
            const isSecondPaymentExemptJump =
                (isFullyPaid || isImmediate) &&
                normalizedCurrent === 'ready_for_delivery' &&
                normalizedNew === 'shipped_to_costumer';

            // Solo bloquear si ambos están en la secuencia y se salta más de 1 paso adelante
            if (newStatus !== 'Cancelled' && newStatus !== 'cancelled' && currentIndex !== -1 && newIndex !== -1) {
                if (newIndex > currentIndex + 1 && !isSecondPaymentExemptJump) {
                    return { success: false, error: 'No puedes saltarte estados. Debes seguir la secuencia uno a uno.' }
                }
            }
        }

        const { error } = await supabase
            .from('orders')
            .update({ status: newStatus })
            .eq('id', orderId)

        if (error) {
            return { success: false, error: error.message }
        }

        // Registrar historial de estado
        try {
            await supabase.from('order_status_history').insert({
                order_id: orderId,
                old_status: currentOrder?.status ?? null,
                new_status: newStatus,
                changed_by: user.id,
            });
        } catch (historyError) {
            console.warn('Error registrando historial de estado:', historyError);
        }

        // 📧 Enviar correo de notificación (no crítico — un fallo aquí no debe romper la acción)
        try {
            const { data: orderData } = await supabase
                .from('orders')
                .select('customer_email, customer_name')
                .eq('id', orderId)
                .single();

            if (orderData?.customer_email) {
                const { sendOrderStatusUpdateEmail } = await import('@/lib/email');
                await sendOrderStatusUpdateEmail({
                    customerName: orderData.customer_name,
                    customerEmail: orderData.customer_email,
                    orderId,
                    status: newStatus
                });
            }
        } catch (emailError) {
            // No crítico: loguear pero no propagar el error
            console.warn('Error enviando email de actualización de estado:', emailError);
        }

        revalidateOrderFinancialPaths(orderId)

        return { success: true }
    } catch (err: any) {
        console.error('Error in updateOrderStatus:', err);
        return { success: false, error: err.message || String(err) }
    }
}

export async function updatePaymentStatus(paymentId: string, newStatus: 'pending' | 'verified' | 'rejected') {
    // 🔐 Validar sesión con cliente anon
    const authClient = await createClient()
    const { data: { user }, error: authError } = await authClient.auth.getUser()
    if (authError || !user) throw new Error('Unauthorized')

    // Cliente admin para operaciones DB
    const supabase = createAdminClient()
    // 1. Get payment info first to know order_id and type
    const { data: payment, error: fetchError } = await supabase
        .from('payments')
        .select('order_id, type')
        .eq('id', paymentId)
        .single()

    if (fetchError || !payment) throw new Error('Payment not found')

    // 2. Update Payment
    const updatePayload: Record<string, unknown> = { status: newStatus };
    if (newStatus === 'verified') {
        updatePayload.verified_at = new Date().toISOString();
        updatePayload.verified_by = user.id;
    }

    const { error } = await supabase
        .from('payments')
        .update(updatePayload)
        .eq('id', paymentId)

    if (error) throw new Error(error.message)

    // 3. Auto-update Order Status if initial payment is verified
    if (newStatus === 'verified' && (payment.type === 'deposit' || payment.type === 'final')) {
        const { error: orderError } = await supabase
            .from('orders')
            .update({ status: 'deposit_paid' })
            // Only update if it's currently in the initial state
            .eq('id', payment.order_id)
            .eq('status', 'pending_payment_50')

        if (orderError) console.error('Could not auto-update order status', orderError)

        // 📧 Enviar correo de notificación de Anticipo (no crítico)
        try {
            const { data: orderData } = await supabase
                .from('orders')
                .select('customer_email, customer_name')
                .eq('id', payment.order_id)
                .single();

            if (orderData?.customer_email) {
                const { sendOrderStatusUpdateEmail } = await import('@/lib/email');
                await sendOrderStatusUpdateEmail({
                    customerName: orderData.customer_name,
                    customerEmail: orderData.customer_email,
                    orderId: payment.order_id,
                    status: 'deposit_paid'
                });
            }
        } catch (emailError) {
            console.warn('Error enviando email de anticipo:', emailError);
        }
    }

    revalidatePath('/admin/orders')
    revalidatePath(`/admin/orders/${payment.order_id}`)
    return { success: true }
}

export async function revalidateConfig() {
    revalidatePath('/', 'layout')
    revalidatePath('/catalogo')
    return { success: true }
}

export async function revalidateProduct(slug: string) {
    revalidatePath(`/producto/${slug}`)
    revalidatePath('/catalogo')
    revalidatePath('/', 'layout')
    return { success: true }
}

/**
 * Registra un pago/abono verificado para una orden (soporta X cantidad de abonos en cualquier estado activo).
 * - Puede verificar un pago `pending` específico (`paymentIdToVerify`) o insertar un nuevo abono verificado.
 * - Opcionalmente puede avanzar el estado logístico (`targetStatus`), o dejarlo intacto (ej. pago adelantado en tránsito).
 * - Siempre envía correo de confirmación de pago al cliente y, si cambia de estado, correo de cambio de estado.
 */
export async function recordOrderPaymentAction(
    orderId: string,
    payload: {
        amount: number;
        method: string;
        bank: string;
        reference: string;
        date: string;
        note?: string | null;
        paymentIdToVerify?: string | null;
        targetStatus?: string | null;
    }
) {
    try {
        const parseResult = registerPaymentSchema.safeParse({
            orderId,
            amount: payload?.amount,
            method: payload?.method,
            bank: payload?.bank,
            reference: payload?.reference,
            date: payload?.date,
            paymentIdToVerify: payload?.paymentIdToVerify ?? null,
            note: payload?.note ?? null,
        });

        if (!parseResult.success) {
            const errorMsg = parseResult.error.issues.map(i => i.message).join(' | ');
            return { success: false, error: `Datos de pago inválidos: ${errorMsg}` };
        }

        const validPayment = parseResult.data;

        // 🔐 Validar sesión con cliente anon
        const authClient = await createClient();
        const { data: { user }, error: authError } = await authClient.auth.getUser();
        if (authError || !user) return { success: false, error: 'Unauthorized' };

        const supabase = createAdminClient();

        // 1. Obtener orden y pagos actuales para calcular saldos y tipo de pago
        const { data: order, error: orderFetchError } = await supabase
            .from('orders')
            .select('id, status, total_amount, customer_name, customer_email, payments:payments!payments_order_id_fkey (id, amount, status, type)')
            .eq('id', orderId)
            .single();

        if (orderFetchError || !order) {
            return { success: false, error: 'Pedido no encontrado' };
        }

        if (order.status === 'Cancelled' || order.status === 'cancelled') {
            return { success: false, error: 'No se pueden registrar pagos en un pedido cancelado.' };
        }

        const existingPayments = Array.isArray(order.payments) ? order.payments : [];
        const previousVerifiedPaid = existingPayments
            .filter((p: { status?: string | null }) => VERIFIED_PAYMENT_STATUSES.has(p.status || ''))
            .reduce((sum: number, p: { amount?: number | null }) => sum + (Number(p.amount) || 0), 0);

        const totalAmount = Number(order.total_amount) || 0;
        const newTotalPaid = Math.round((previousVerifiedPaid + validPayment.amount) * 100) / 100;
        const newRemainingBalance = Math.max(0, Math.round((totalAmount - newTotalPaid) * 100) / 100);

        // Determinar tipo de pago válido para el enum PostgreSQL `payment_type` ('deposit' | 'final')
        const paymentType = resolveDbPaymentType({
            isFullSettlement: newRemainingBalance <= 0.01,
        });

        const noteParts = [
            `Banco: ${validPayment.bank}`,
            `Ref: ${validPayment.reference}`,
            `Fecha: ${validPayment.date}`,
        ];
        if (validPayment.note) {
            noteParts.push(`Nota: ${validPayment.note}`);
        }
        const notesStr = noteParts.join(' | ');

        const paymentData = {
            order_id: validPayment.orderId,
            amount: validPayment.amount,
            type: paymentType,
            status: 'verified',
            provider: 'Transferencia Manual',
            method: validPayment.method,
            notes: notesStr,
            verified_at: new Date().toISOString(),
            verified_by: user.id,
        };

        // 2. Verificar un pago pendiente específico o el depósito inicial pendiente;
        //    para cualquier abono adicional, insertar un nuevo registro (soporta X abonos)
        let targetPendingId: string | null = validPayment.paymentIdToVerify ?? null;

        if (!targetPendingId && previousVerifiedPaid <= 0.01) {
            const pendingInitial = existingPayments.find(
                (p: { status?: string | null }) => p.status === 'pending'
            );
            if (pendingInitial) {
                targetPendingId = pendingInitial.id;
            }
        }

        let paymentError;
        if (targetPendingId) {
            const { error } = await supabase
                .from('payments')
                .update(paymentData)
                .eq('id', targetPendingId)
                .eq('order_id', orderId);
            paymentError = error;
        } else {
            const { error } = await supabase
                .from('payments')
                .insert(paymentData);
            paymentError = error;
        }

        if (paymentError) {
            return { success: false, error: 'Error al registrar pago: ' + paymentError.message };
        }

        const requestedStatus = payload.targetStatus && payload.targetStatus !== order.status
            ? payload.targetStatus
            : null;

        let finalStatus = order.status;

        // 3. Si se solicitó avanzar estado logístico, ejecutar transición (envía email de cambio de estado)
        if (requestedStatus) {
            const statusResult = await updateOrderStatus(orderId, requestedStatus, undefined, true);
            if (!statusResult.success) {
                // El pago ya quedó guardado; avisamos del error de estado y enviamos recibo de pago
                revalidateOrderFinancialPaths(orderId);
                return {
                    success: false,
                    error: `El pago se registró, pero no se pudo cambiar el estado: ${statusResult.error}`,
                };
            }
            finalStatus = requestedStatus;
        }

        // 4. 📧 SIEMPRE enviar correo de confirmación del pago/abono al cliente
        try {
            if (order.customer_email) {
                const { sendPaymentReceivedEmail } = await import('@/lib/email');
                await sendPaymentReceivedEmail({
                    customerName: order.customer_name || 'Cliente',
                    customerEmail: order.customer_email,
                    orderId,
                    amountPaid: validPayment.amount,
                    totalAmount,
                    totalPaid: newTotalPaid,
                    remainingBalance: newRemainingBalance,
                    currentStatusLabel: getOrderStatusReadableLabel(finalStatus),
                    paymentMethod: `${validPayment.method} (${validPayment.bank})`,
                    paymentReference: validPayment.reference,
                });
            }
        } catch (emailError) {
            console.warn('Error enviando correo de pago recibido:', emailError);
        }

        revalidateOrderFinancialPaths(orderId);

        return {
            success: true,
            newTotalPaid,
            newRemainingBalance,
            finalStatus,
        };
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        console.error('Error in recordOrderPaymentAction:', message);
        return { success: false, error: message };
    }
}

/**
 * Rechaza un pago pendiente (ej. comprobante inválido o no acreditado).
 */
export async function rejectPaymentAction(paymentId: string, reason?: string) {
    try {
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (!uuidRegex.test(paymentId)) {
            return { success: false, error: 'ID de pago inválido' };
        }

        const authClient = await createClient();
        const { data: { user }, error: authError } = await authClient.auth.getUser();
        if (authError || !user) return { success: false, error: 'Unauthorized' };

        const supabase = createAdminClient();

        const { data: payment, error: fetchError } = await supabase
            .from('payments')
            .select('id, order_id, status, notes')
            .eq('id', paymentId)
            .single();

        if (fetchError || !payment) {
            return { success: false, error: 'Pago no encontrado' };
        }

        if (VERIFIED_PAYMENT_STATUSES.has(payment.status || '')) {
            return { success: false, error: 'No se puede rechazar un pago que ya está verificado.' };
        }

        const trimmedReason = reason?.trim();
        const updatedNotes = trimmedReason
            ? [payment.notes, `Rechazado: ${trimmedReason}`].filter(Boolean).join(' | ')
            : payment.notes;

        const { error: updateError } = await supabase
            .from('payments')
            .update({
                status: 'rejected',
                notes: updatedNotes,
            })
            .eq('id', paymentId);

        if (updateError) {
            return { success: false, error: updateError.message };
        }

        revalidateOrderFinancialPaths(payment.order_id);
        return { success: true };
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        console.error('Error in rejectPaymentAction:', message);
        return { success: false, error: message };
    }
}

/**
 * Ajusta el precio unitario de un artículo del pedido (descuento comercial, precio especial o cortesía)
 * y sincroniza automáticamente `subtotal`, `total_amount`, `deposit_amount` y auditoría en `order_notes`
 * para mantener contabilidad, márgenes y cobranza 100% alineados.
 */
export async function updateOrderItemPriceAction(input: {
    orderId: string;
    orderItemId: string;
    unitPrice: number;
    unitCost?: number | null;
    reason?: string | null;
}) {
    try {
        const parseResult = updateOrderItemPriceSchema.safeParse(input);
        if (!parseResult.success) {
            const errorMsg = parseResult.error.issues.map(i => i.message).join(' | ');
            return { success: false, error: errorMsg };
        }

        const { orderId, orderItemId, unitPrice, unitCost, reason } = parseResult.data;
        const costProvided = input.unitCost !== undefined;

        const authClient = await createClient();
        const { data: { user }, error: authError } = await authClient.auth.getUser();
        if (authError || !user) return { success: false, error: 'Unauthorized' };

        const supabase = createAdminClient();

        // 1. Obtener orden y todos sus ítems actuales (con fallback si aún no corre la migración de unit_cost)
        let order: any = null;
        let orderError: any = null;

        const fullRes = await supabase
            .from('orders')
            .select(`
                id,
                status,
                subtotal,
                discount_amount,
                total_amount,
                order_items (
                    id,
                    quantity,
                    unit_price,
                    unit_cost,
                    item_label,
                    product_variants (${VARIANT_COST_SELECT}),
                    products (name, teams (name))
                )
            `)
            .eq('id', orderId)
            .single();

        if (fullRes.error && (fullRes.error.code === '42703' || fullRes.error.message?.includes('does not exist'))) {
            const legacyRes = await supabase
                .from('orders')
                .select(`
                    id,
                    status,
                    subtotal,
                    discount_amount,
                    total_amount,
                    order_items (
                        id,
                        quantity,
                        unit_price,
                        product_variants (${VARIANT_COST_SELECT}),
                        products (name, teams (name))
                    )
                `)
                .eq('id', orderId)
                .single();
            order = legacyRes.data;
            orderError = legacyRes.error;
        } else {
            order = fullRes.data;
            orderError = fullRes.error;
        }

        if (orderError || !order) {
            return { success: false, error: 'Pedido no encontrado' };
        }

        if (order.status === 'Cancelled' || order.status === 'cancelled') {
            return { success: false, error: 'No se pueden modificar precios o costos en un pedido cancelado.' };
        }

        const items = Array.isArray(order.order_items) ? order.order_items : [];
        const targetItem = items.find((i: { id: string }) => i.id === orderItemId);

        if (!targetItem) {
            return { success: false, error: 'Artículo no encontrado en este pedido' };
        }

        const oldUnitPrice = Number(targetItem.unit_price) || 0;
        const normalizedNewPrice = Math.round(unitPrice * 100) / 100;
        const priceChanged = Math.abs(oldUnitPrice - normalizedNewPrice) >= 0.01;

        const rawVariant = Array.isArray(targetItem.product_variants)
            ? targetItem.product_variants[0]
            : targetItem.product_variants;
        const oldStoredCost = targetItem.unit_cost == null ? null : Number(targetItem.unit_cost);
        const oldEffectiveCost = oldStoredCost ?? getVariantCost(rawVariant);
        const normalizedNewCost = unitCost == null ? null : Math.round(unitCost * 100) / 100;

        const costChanged =
            costProvided &&
            ((oldStoredCost === null && normalizedNewCost !== null) ||
                (oldStoredCost !== null && normalizedNewCost === null) ||
                (oldStoredCost !== null &&
                    normalizedNewCost !== null &&
                    Math.abs(oldStoredCost - normalizedNewCost) >= 0.01));

        if (!priceChanged && !costChanged) {
            return { success: false, error: 'No hay cambios respecto al precio y costo actuales.' };
        }

        // 2. Preservar el costo de envío exacto antes del recálculo
        const oldSubtotal = Number(order.subtotal) || 0;
        const oldDiscount = Number(order.discount_amount) || 0;
        const oldTotal = Number(order.total_amount) || 0;
        const preservedShipping = Math.max(0, Math.round((oldTotal + oldDiscount - oldSubtotal) * 100) / 100);

        // 3. Actualizar precio y/o costo en order_items
        const itemUpdatePayload: Record<string, unknown> = {};
        if (priceChanged) itemUpdatePayload.unit_price = normalizedNewPrice;
        if (costChanged) itemUpdatePayload.unit_cost = normalizedNewCost;

        const { error: itemUpdateError } = await supabase
            .from('order_items')
            .update(itemUpdatePayload)
            .eq('id', orderItemId)
            .eq('order_id', orderId);

        if (itemUpdateError) {
            if (
                costChanged &&
                (itemUpdateError.code === '42703' || itemUpdateError.message?.includes('unit_cost'))
            ) {
                return {
                    success: false,
                    error: 'Ejecuta primero la migración SQL 20261217_quick_sales.sql en Supabase para guardar costos por pedido.',
                };
            }
            return { success: false, error: 'Error al actualizar el artículo: ' + itemUpdateError.message };
        }

        // 4. Recalcular totales del pedido solo si cambió el precio de venta
        let newSubtotal = oldSubtotal;
        let newTotal = oldTotal;

        if (priceChanged) {
            newSubtotal = Math.round(
                items.reduce((sum: number, item: { id: string; quantity?: number | null; unit_price?: number | null }) => {
                    const qty = Number(item.quantity) || 0;
                    const price = item.id === orderItemId ? normalizedNewPrice : (Number(item.unit_price) || 0);
                    return sum + price * qty;
                }, 0) * 100
            ) / 100;

            const effectiveDiscount = Math.min(oldDiscount, newSubtotal);
            newTotal = Math.round((Math.max(0, newSubtotal - effectiveDiscount) + preservedShipping) * 100) / 100;
            const newDepositAmount = Math.round((newTotal / 2) * 100) / 100;

            const { error: orderUpdateError } = await supabase
                .from('orders')
                .update({
                    subtotal: newSubtotal,
                    discount_amount: effectiveDiscount,
                    total_amount: newTotal,
                    deposit_amount: newDepositAmount,
                })
                .eq('id', orderId);

            if (orderUpdateError) {
                return { success: false, error: 'Error al recalcular totales del pedido: ' + orderUpdateError.message };
            }
        }

        // 5. Registrar auditoría automática en Notas Internas
        try {
            const rawProducts = targetItem.products as { name?: string | null; teams?: { name?: string | null } | { name?: string | null }[] | null } | { name?: string | null; teams?: { name?: string | null } | { name?: string | null }[] | null }[] | null;
            const prodRel = Array.isArray(rawProducts) ? rawProducts[0] : rawProducts;
            const rawTeams = prodRel?.teams;
            const teamRel = Array.isArray(rawTeams) ? rawTeams[0] : rawTeams;
            const productLabel = teamRel?.name
                ? `${teamRel.name} — ${prodRel?.name || targetItem.item_label || 'Artículo'}`
                : prodRel?.name || targetItem.item_label || 'Artículo';
            const qty = Number(targetItem.quantity) || 1;
            const reasonSuffix = reason ? ` | Motivo: ${reason}` : '';

            const changes: string[] = [];
            if (priceChanged) {
                changes.push(
                    `Precio: L ${oldUnitPrice.toLocaleString('es-HN')} → L ${normalizedNewPrice.toLocaleString('es-HN')} c/u (Total: L ${oldTotal.toLocaleString('es-HN')} → L ${newTotal.toLocaleString('es-HN')})`
                );
            }
            if (costChanged) {
                const prevCostLabel = oldEffectiveCost != null ? `L ${oldEffectiveCost.toLocaleString('es-HN')}` : 'Sin costo';
                const nextCostLabel = normalizedNewCost != null ? `L ${normalizedNewCost.toLocaleString('es-HN')}` : 'Costo catálogo';
                changes.push(`Costo prov.: ${prevCostLabel} → ${nextCostLabel} c/u`);
            }

            await supabase.from('order_notes').insert({
                order_id: orderId,
                admin_email: user.email || 'Admin',
                note: `🏷️ Ajuste en ${productLabel} (x${qty}): ${changes.join(' · ')}.${reasonSuffix}`,
            });
        } catch (noteError) {
            console.warn('No se pudo registrar nota de auditoría del ajuste:', noteError);
        }

        revalidateOrderFinancialPaths(orderId);

        return {
            success: true,
            newSubtotal,
            newTotal,
        };
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        console.error('Error in updateOrderItemPriceAction:', message);
        return { success: false, error: message };
    }
}

/**
 * Ajusta el costo de envío de un pedido (ej. envío gratis, tarifa especial o recargo de zona)
 * recalculando `total_amount` y `deposit_amount` y registrando auditoría en `order_notes`.
 * Contabilidad (`shippingRevenue = total_amount + discount_amount - subtotal`) se sincroniza automáticamente.
 */
export async function updateOrderShippingCostAction(input: {
    orderId: string;
    shippingCost: number;
    reason?: string | null;
}) {
    try {
        const parseResult = updateOrderShippingCostSchema.safeParse(input);
        if (!parseResult.success) {
            const errorMsg = parseResult.error.issues.map(i => i.message).join(' | ');
            return { success: false, error: errorMsg };
        }

        const { orderId, shippingCost, reason } = parseResult.data;

        const authClient = await createClient();
        const { data: { user }, error: authError } = await authClient.auth.getUser();
        if (authError || !user) return { success: false, error: 'Unauthorized' };

        const supabase = createAdminClient();

        const { data: order, error: orderError } = await supabase
            .from('orders')
            .select('id, status, subtotal, discount_amount, total_amount')
            .eq('id', orderId)
            .single();

        if (orderError || !order) {
            return { success: false, error: 'Pedido no encontrado' };
        }

        if (order.status === 'Cancelled' || order.status === 'cancelled') {
            return { success: false, error: 'No se puede modificar el envío en un pedido cancelado.' };
        }

        const subtotal = Number(order.subtotal) || 0;
        const discountAmount = Number(order.discount_amount) || 0;
        const oldTotal = Number(order.total_amount) || 0;
        const oldShipping = Math.max(0, Math.round((oldTotal + discountAmount - subtotal) * 100) / 100);
        const newShipping = Math.round(shippingCost * 100) / 100;

        if (Math.abs(oldShipping - newShipping) < 0.01) {
            return { success: false, error: 'El nuevo costo de envío es igual al actual.' };
        }

        const newTotal = Math.round((Math.max(0, subtotal - discountAmount) + newShipping) * 100) / 100;
        const newDepositAmount = Math.round((newTotal / 2) * 100) / 100;

        const { error: updateError } = await supabase
            .from('orders')
            .update({
                total_amount: newTotal,
                deposit_amount: newDepositAmount,
            })
            .eq('id', orderId);

        if (updateError) {
            return { success: false, error: 'Error al actualizar envío: ' + updateError.message };
        }

        try {
            const oldLabel = oldShipping > 0 ? `L ${oldShipping.toLocaleString('es-HN')}` : 'Gratis';
            const newLabel = newShipping > 0 ? `L ${newShipping.toLocaleString('es-HN')}` : 'Gratis';
            const reasonSuffix = reason ? ` | Motivo: ${reason}` : '';

            await supabase.from('order_notes').insert({
                order_id: orderId,
                admin_email: user.email || 'Admin',
                note: `🚚 Ajuste de envío: ${oldLabel} → ${newLabel}. Total pedido: L ${oldTotal.toLocaleString('es-HN')} → L ${newTotal.toLocaleString('es-HN')}.${reasonSuffix}`,
            });
        } catch (noteError) {
            console.warn('No se pudo registrar nota de auditoría del ajuste de envío:', noteError);
        }

        revalidateOrderFinancialPaths(orderId);

        return {
            success: true,
            newShipping,
            newTotal,
        };
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        console.error('Error in updateOrderShippingCostAction:', message);
        return { success: false, error: message };
    }
}

export async function registerPaymentAction(orderId: string, statusConfig: { newStatus: string, payment: { amount: number, method: string, bank: string, reference: string, date: string } }) {
    return recordOrderPaymentAction(orderId, {
        amount: statusConfig.payment.amount,
        method: statusConfig.payment.method,
        bank: statusConfig.payment.bank,
        reference: statusConfig.payment.reference,
        date: statusConfig.payment.date,
        targetStatus: statusConfig.newStatus,
    });
}

/**
 * Activa o desactiva el badge "⚡ EN VIVO" en un producto.
 * @param productId UUID del producto
 * @param hours  Duración en horas (2 | 4 | 8). Pasar null para desactivar.
 */
export async function setProductTrending(productId: string, hours: number | null) {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) throw new Error('Unauthorized')

    const trendingUntil = hours
        ? new Date(Date.now() + hours * 60 * 60 * 1000).toISOString()
        : null

    const { error } = await supabase
        .from('products')
        .update({ trending_until: trendingUntil })
        .eq('id', productId)

    if (error) throw new Error(error.message)

    revalidatePath('/catalogo')
    revalidatePath('/admin/productos')
}

/** Revalida el cache del home y catálogo tras cambios en banners */
export async function revalidateBannersAction() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Unauthorized')
    revalidatePath('/')
    revalidatePath('/catalogo')
}

/**
 * Sincroniza y garantiza ordenamiento único con corrimiento automático de productos destacados.
 * Si un producto toma la posición N (ej. 0), los demás se desplazan correlativamente (+1).
 */
export async function syncFeaturedOrderAction(params: {
    targetProductId?: string | null;
    targetOrder?: number;
    isFeatured: boolean;
}) {
    const authClient = await createClient()
    const { data: { user }, error: authError } = await authClient.auth.getUser()
    if (authError || !user) {
        return { success: false, error: 'Unauthorized' }
    }

    const supabase = createAdminClient()

    // 1. Obtener todos los productos destacados activos (y no eliminados)
    const { data: featuredProducts, error } = await supabase
        .from('products')
        .select('id, name, sort_order, created_at')
        .eq('featured', true)
        .is('deleted_at', null)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true })

    if (error) {
        console.error('Error fetching featured products in syncFeaturedOrderAction:', error)
        return { success: false, error: error.message }
    }

    const targetId = params.targetProductId
    const isTargetFeatured = Boolean(params.isFeatured)
    const rawOrder = Number(params.targetOrder)
    const requestedOrder = isNaN(rawOrder) ? 0 : Math.max(0, Math.floor(rawOrder))

    // Remover targetId de la lista existente para insertarlo limpiamente en su nueva posición
    const listWithoutTarget = (featuredProducts || []).filter(p => p.id !== targetId)

    let finalOrderedList: { id: string; sort_order?: number }[] = []

    if (isTargetFeatured && targetId) {
        // Determinamos el índice donde debe insertarse:
        // Si pide 0 -> va al inicio (índice 0) y los demás se desplazan hacia abajo (+1)
        // Si pide un número mayor a la longitud de la lista -> va al final
        const insertIndex = Math.min(requestedOrder, listWithoutTarget.length)
        
        finalOrderedList = [...listWithoutTarget]
        finalOrderedList.splice(insertIndex, 0, { id: targetId })
    } else {
        // Si no es destacado, la lista queda sin el target
        finalOrderedList = [...listWithoutTarget]
    }

    // Actualizar sort_order de cada producto para que sea su índice único (0, 1, 2, 3...)
    const updates: PromiseLike<any>[] = []
    
    finalOrderedList.forEach((item, index) => {
        const previousItem = (featuredProducts || []).find(p => p.id === item.id)
        if (!previousItem || previousItem.sort_order !== index) {
            updates.push(
                supabase
                    .from('products')
                    .update({ sort_order: index, featured: true })
                    .eq('id', item.id)
            )
        }
    })

    // Si el target no es destacado pero estaba en featured en la BD, desmarcarlo
    if (!isTargetFeatured && targetId) {
        updates.push(
            supabase
                .from('products')
                .update({ featured: false })
                .eq('id', targetId)
        )
    }

    if (updates.length > 0) {
        const results = await Promise.allSettled(updates)
        const failed = results.filter(r => r.status === 'rejected')
        if (failed.length > 0) {
            console.error('Algunas actualizaciones de orden fallaron:', failed)
        }
    }

    revalidatePath('/')
    revalidatePath('/catalogo')
    revalidatePath('/admin/productos')

    const assignedOrder = isTargetFeatured && targetId
        ? finalOrderedList.findIndex(p => p.id === targetId)
        : null

    return { success: true, assignedOrder }
}

/**
 * Elimina permanentemente un pedido y todos sus registros relacionados.
 * ⚠️ Esta acción es irreversible.
 *
 * Elimina en orden para respetar FK constraints:
 * order_status_history → order_notes → payments → order_items → orders
 *
 * Nota: Si las FKs tienen ON DELETE CASCADE en Supabase, los DELETE
 * de tablas hijas son redundantes pero inofensivos — garantizan
 * compatibilidad sin importar la configuración de la BD.
 */
export async function deleteOrderAction(orderId: string) {
    try {
        // 🔐 Validar sesión
        const authClient = await createClient()
        const { data: { user }, error: authError } = await authClient.auth.getUser()
        if (authError || !user) {
            return { success: false, error: 'No autorizado' }
        }

        // 🛡️ Validar que el orderId es un UUID válido
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
        if (!uuidRegex.test(orderId)) {
            return { success: false, error: 'ID de pedido inválido' }
        }

        // Cliente admin para bypasear RLS
        const supabase = createAdminClient()

        // Verificar que el pedido existe
        const { data: order, error: fetchError } = await supabase
            .from('orders')
            .select('id, status')
            .eq('id', orderId)
            .single()

        if (fetchError || !order) {
            return { success: false, error: 'Pedido no encontrado' }
        }

        // 1. Eliminar historial de estados
        const { error: historyError } = await supabase
            .from('order_status_history')
            .delete()
            .eq('order_id', orderId)
        if (historyError) console.warn('Error borrando historial:', historyError.message)

        // 2. Eliminar notas internas
        const { error: notesError } = await supabase
            .from('order_notes')
            .delete()
            .eq('order_id', orderId)
        if (notesError) console.warn('Error borrando notas:', notesError.message)

        // 3. Eliminar uso de códigos de descuento
        const { error: discountError } = await supabase
            .from('discount_code_usage')
            .delete()
            .eq('order_id', orderId)
        if (discountError) console.warn('Error borrando discount_code_usage:', discountError.message)

        // 4. Eliminar pagos
        const { error: paymentsError } = await supabase
            .from('payments')
            .delete()
            .eq('order_id', orderId)
        if (paymentsError) console.warn('Error borrando pagos:', paymentsError.message)

        // 5. Eliminar items del pedido
        const { error: itemsError } = await supabase
            .from('order_items')
            .delete()
            .eq('order_id', orderId)
        if (itemsError) {
            return { success: false, error: 'Error al eliminar items: ' + itemsError.message }
        }

        // 6. Eliminar el pedido
        const { error: orderError } = await supabase
            .from('orders')
            .delete()
            .eq('id', orderId)
        if (orderError) {
            return { success: false, error: 'Error al eliminar el pedido: ' + orderError.message }
        }

        revalidatePath('/admin/orders')
        revalidatePath('/admin/contabilidad')
        revalidatePath('/admin/analiticas')
        revalidatePath('/admin')

        return { success: true }
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err)
        console.error('Error en deleteOrderAction:', message)
        return { success: false, error: message }
    }
}

/**
 * Elimina permanentemente un producto y todas sus dependencias en orden estricto de FK.
 * Si el producto forma parte de pedidos históricos (`order_items`), protege la contabilidad:
 * - Con `fallbackToTrash: true` (desde Edición): lo mueve a Papelera (soft-delete) y lo desactiva.
 * - Con `fallbackToTrash: false` (desde Papelera): bloquea el borrado definitivo y devuelve el motivo.
 *
 * ⚠️ Requiere sesión activa con rol `super_admin` en `admin_whitelist`.
 */
export async function deleteProductPermanentlyAction(
    productId: string,
    slug?: string,
    options?: { fallbackToTrash?: boolean }
): Promise<{
    success: boolean;
    softDeleted?: boolean;
    hasOrders?: boolean;
    message?: string;
    error?: string;
}> {
    try {
        // 🛡️ Validar UUID del producto
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
        if (!uuidRegex.test(productId)) {
            return { success: false, error: 'ID de producto inválido' }
        }

        // 🔐 Validar sesión con cliente anon (cookies)
        const authClient = await createClient()
        const { data: { user }, error: authError } = await authClient.auth.getUser()
        if (authError || !user) {
            return { success: false, error: 'No autorizado' }
        }

        // Cliente admin para verificar whitelist y operar sin bloqueos RLS
        const supabase = createAdminClient()

        // 🔐 Verificar rol super_admin en admin_whitelist
        const { data: adminRecord, error: adminError } = await supabase
            .from('admin_whitelist')
            .select('id, role')
            .eq('id', user.id)
            .single()

        if (adminError || !adminRecord || adminRecord.role !== 'super_admin') {
            return { success: false, error: 'Solo un Super Admin puede eliminar productos.' }
        }

        // Obtener slug actual del producto si existe
        const { data: existingProduct } = await supabase
            .from('products')
            .select('id, slug')
            .eq('id', productId)
            .maybeSingle()

        const resolvedSlug = slug || existingProduct?.slug || undefined

        // 1. Obtener todas las variantes del producto
        const { data: variantsData, error: variantsFetchError } = await supabase
            .from('product_variants')
            .select('id')
            .eq('product_id', productId)

        if (variantsFetchError) {
            return {
                success: false,
                error: 'Error al consultar variantes del producto: ' + variantsFetchError.message,
            }
        }

        const variantIds = (variantsData || []).map((v: { id: string }) => v.id)

        // 2. Verificar si existen order_items que referencien este producto o sus variantes
        let hasOrderItems = false

        const { count: productOrdersCount, error: prodOrderErr } = await supabase
            .from('order_items')
            .select('id', { count: 'exact', head: true })
            .eq('product_id', productId)

        if (prodOrderErr) {
            return {
                success: false,
                error: 'Error al verificar pedidos vinculados: ' + prodOrderErr.message,
            }
        }

        if ((productOrdersCount ?? 0) > 0) {
            hasOrderItems = true
        } else if (variantIds.length > 0) {
            const { count: variantOrdersCount, error: varOrderErr } = await supabase
                .from('order_items')
                .select('id', { count: 'exact', head: true })
                .in('variant_id', variantIds)

            if (varOrderErr) {
                return {
                    success: false,
                    error: 'Error al verificar variantes en pedidos: ' + varOrderErr.message,
                }
            }

            if ((variantOrdersCount ?? 0) > 0) {
                hasOrderItems = true
            }
        }

        const fallbackToTrash = options?.fallbackToTrash ?? false

        if (hasOrderItems) {
            if (fallbackToTrash) {
                const { error: softDeleteError } = await supabase
                    .from('products')
                    .update({
                        deleted_at: new Date().toISOString(),
                        active: false,
                        featured: false,
                    })
                    .eq('id', productId)

                if (softDeleteError) {
                    return {
                        success: false,
                        error: 'Error al mover el producto a la papelera: ' + softDeleteError.message,
                    }
                }

                await syncFeaturedOrderAction({
                    targetProductId: productId,
                    isFeatured: false,
                })

                revalidatePath('/admin/productos')
                revalidatePath('/admin/settings/trash')
                revalidatePath('/catalogo')
                revalidatePath('/')
                if (resolvedSlug) {
                    revalidatePath(`/producto/${resolvedSlug}`)
                }

                return {
                    success: true,
                    softDeleted: true,
                    message:
                        'Este producto está en pedidos históricos; se movió a la Papelera y se desactivó para proteger la contabilidad.',
                }
            }

            return {
                success: false,
                hasOrders: true,
                error: 'Este producto forma parte de pedidos históricos y no puede eliminarse definitivamente para proteger la contabilidad.',
            }
        }

        // 3. Eliminar tablas dependientes en orden estricto de FK
        if (variantIds.length > 0) {
            const { error: variantSizesError } = await supabase
                .from('variant_sizes')
                .delete()
                .in('variant_id', variantIds)
            if (variantSizesError) {
                console.warn('Error borrando variant_sizes:', variantSizesError.message)
            }
        }

        const { error: variantsDeleteError } = await supabase
            .from('product_variants')
            .delete()
            .eq('product_id', productId)
        if (variantsDeleteError) {
            return {
                success: false,
                error: 'Error al eliminar variantes del producto: ' + variantsDeleteError.message,
            }
        }

        const optionalChildTables = [
            'product_patches',
            'product_leagues',
            'product_images',
            'product_players',
            'product_audience',
            'special_banner_products',
            'product_share_events',
        ] as const

        for (const table of optionalChildTables) {
            const { error: childError } = await supabase
                .from(table)
                .delete()
                .eq('product_id', productId)
            if (childError) {
                console.warn(`Error borrando ${table}:`, childError.message)
            }
        }

        // 4. Eliminar finalmente el producto
        const { error: productDeleteError } = await supabase
            .from('products')
            .delete()
            .eq('id', productId)

        if (productDeleteError) {
            return {
                success: false,
                error: 'Error al eliminar el producto: ' + productDeleteError.message,
            }
        }

        await syncFeaturedOrderAction({
            targetProductId: productId,
            isFeatured: false,
        })

        revalidatePath('/admin/productos')
        revalidatePath('/admin/settings/trash')
        revalidatePath('/catalogo')
        revalidatePath('/')
        if (resolvedSlug) {
            revalidatePath(`/producto/${resolvedSlug}`)
        }

        return { success: true }
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err)
        console.error('Error en deleteProductPermanentlyAction:', message)
        return { success: false, error: message }
    }
}
