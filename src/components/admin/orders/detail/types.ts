import { SITE_URL } from "@/lib/config/site";
import type { WithVariantCost } from '@/lib/catalog/variantCost';

export interface OrderDetailItem {
    id: string;
    quantity: number;
    unit_price: number;
    unit_cost?: number | null;
    item_label?: string | null;
    personalization_type?: string | null;
    custom_name?: string | null;
    custom_number?: string | number | null;
    patch_id?: string | null;
    products?: {
        name?: string | null;
        image_url?: string | null;
        teams?: { name?: string | null } | { name?: string | null }[] | null;
    } | null;
    product_variants?: ({ version?: string | null } & WithVariantCost) | null;
    sizes?: {
        label?: string | null;
    } | null;
    patches?: {
        name?: string | null;
    } | null;
    players?: {
        name?: string | null;
        number?: string | number | null;
    } | null;
}

export interface OrderDetailPayment {
    id: string;
    amount: number;
    type: string;
    status: string;
    method: string;
    provider?: string | null;
    created_at: string;
    verified_at?: string | null;
    notes?: string | null;
    proof_url?: string | null;
}

export interface OrderNoteItem {
    id: string;
    note: string;
    admin_email: string | null;
    created_at: string;
}

export interface OrderStatusHistoryItem {
    id: string;
    old_status: string | null;
    new_status: string;
    created_at: string;
}

export interface OrderDetailData {
    id: string;
    created_at: string;
    status: string;
    customer_name: string;
    customer_email?: string | null;
    customer_phone?: string | null;
    shipping_address?: string | null;
    shipping_municipality?: string | null;
    shipping_department?: string | null;
    subtotal: number;
    discount_amount: number;
    total_amount: number;
    deposit_amount?: number;
    sales_channel?: string | null;
    fulfillment_type?: string | null;
    archived_at?: string | null;
    archived_by?: string | null;
    order_items: OrderDetailItem[];
    payments: OrderDetailPayment[];
}

export interface LifecycleStep {
    key: string;
    shortLabel: string;
    label: string;
}

export const ORDER_LIFECYCLE_STEPS: LifecycleStep[] = [
    { key: 'pending_payment_50', shortLabel: 'Verificar', label: 'Por verificar' },
    { key: 'deposit_paid', shortLabel: 'Anticipo', label: 'Anticipo confirmado' },
    { key: 'processing', shortLabel: 'Proveedor', label: 'En proveedor' },
    { key: 'in_transit', shortLabel: 'Tránsito', label: 'En tránsito' },
    { key: 'ready_for_delivery', shortLabel: 'Listo', label: 'Listo para entrega' },
    { key: 'pending_second_payment', shortLabel: '2do Pago', label: 'Pendiente saldo' },
    { key: 'shipped_to_costumer', shortLabel: 'Enviado', label: 'Enviado al cliente' },
    { key: 'completed', shortLabel: 'Entregado', label: 'Entregado' },
];

export const IMMEDIATE_LIFECYCLE_STEPS: LifecycleStep[] = [
    { key: 'ready_for_delivery', shortLabel: 'Por entregar', label: 'Por entregar' },
    { key: 'shipped_to_costumer', shortLabel: 'En camino', label: 'En camino' },
    { key: 'completed', shortLabel: 'Entregado', label: 'Entregado' },
];

export const VERIFIED_PAYMENT_STATUSES = ['verified', 'succeeded', 'completed'];

export function normalizeOrderStatus(status: string): string {
    if (status === 'shipped_to_hn' || status === 'in_customs') return 'in_transit';
    if (status === 'paid_full') return 'completed';
    if (status === 'payment_verified') return 'deposit_paid';
    if (status === 'cancelled') return 'Cancelled';
    return status;
}

export function isCancelledOrder(status: string): boolean {
    return status === 'Cancelled' || status === 'cancelled';
}

export function getNextLogicalStatus(
    currentStatus: string,
    isFullyPaid: boolean,
    fulfillmentType?: string | null
): LifecycleStep | null {
    const normalized = normalizeOrderStatus(currentStatus);
    if (normalized === 'Cancelled' || normalized === 'completed') return null;

    if (fulfillmentType === 'inmediata') {
        const idx = IMMEDIATE_LIFECYCLE_STEPS.findIndex((s) => s.key === normalized);
        if (idx === -1 || idx >= IMMEDIATE_LIFECYCLE_STEPS.length - 1) return null;
        return IMMEDIATE_LIFECYCLE_STEPS[idx + 1] || null;
    }

    const currentIdx = ORDER_LIFECYCLE_STEPS.findIndex((s) => s.key === normalized);
    if (currentIdx === -1 || currentIdx >= ORDER_LIFECYCLE_STEPS.length - 1) return null;

    // Si ya está 100% saldado y listo para entrega, saltar directo a "Enviado al cliente"
    if (normalized === 'ready_for_delivery' && isFullyPaid) {
        return ORDER_LIFECYCLE_STEPS.find((s) => s.key === 'shipped_to_costumer') || null;
    }

    return ORDER_LIFECYCLE_STEPS[currentIdx + 1] || null;
}

export function getItemDisplayName(item: OrderDetailItem): string {
    if (!item.products?.name && item.item_label) {
        return item.item_label;
    }
    const teamsRel = item.products?.teams;
    const teamName = Array.isArray(teamsRel) ? teamsRel[0]?.name : teamsRel?.name;
    const productName = item.products?.name || item.item_label || 'Producto';
    return teamName ? `${teamName} — ${productName}` : productName;
}

export function buildContextualWhatsAppUrl(order: {
    id: string;
    customer_name: string;
    customer_phone?: string | null;
    status: string;
    remainingBalance: number;
}): string {
    const cleanPhone = order.customer_phone?.replace(/\D/g, '') || '';
    const fullPhone = cleanPhone.startsWith('504') ? cleanPhone : `504${cleanPhone}`;
    const shortId = order.id.slice(0, 8).toUpperCase();
    const firstName = order.customer_name?.split(' ')[0] || '';
    const normalized = normalizeOrderStatus(order.status);

    const siteUrl = SITE_URL;
    const payUrl = `${siteUrl}/pagar/${order.id}`;

    let msg = `¡Hola ${firstName}! Te saludamos de 90+5 Store respecto a tu pedido #${shortId}.`;

    if (normalized === 'pending_payment_50') {
        msg = `¡Hola ${firstName}! Recibimos tu pedido #${shortId} en 90+5 Store. Puedes completar tu anticipo con tarjeta o ver nuestras cuentas y subir tu comprobante aquí: ${payUrl}`;
    } else if (normalized === 'in_transit') {
        msg = order.remainingBalance > 0.01
            ? `¡Hola ${firstName}! Tu pedido #${shortId} de 90+5 Store ya viene en tránsito. Si deseas abonar o saldar tu pendiente (L ${order.remainingBalance.toLocaleString('es-HN')}) con tarjeta o transferencia puedes hacerlo aquí: ${payUrl}`
            : `¡Hola ${firstName}! Tu pedido #${shortId} de 90+5 Store ya viene en tránsito y está 100% saldado. Al llegar saldrá directo hacia ti.`;
    } else if (normalized === 'ready_for_delivery' || normalized === 'pending_second_payment') {
        msg = order.remainingBalance > 0.01
            ? `¡Hola ${firstName}! ¡Tu pedido #${shortId} ya llegó y está listo para envío! Para despacharlo hoy mismo solo resta el saldo de L ${order.remainingBalance.toLocaleString('es-HN')}. Puedes pagarlo con tarjeta o transferencia aquí: ${payUrl}`
            : `¡Hola ${firstName}! ¡Tu pedido #${shortId} ya llegó y como está 100% saldado lo estamos preparando para enviártelo!`;
    } else if (normalized === 'shipped_to_costumer') {
        msg = `¡Hola ${firstName}! Tu pedido #${shortId} de 90+5 Store ya salió en ruta hacia tu dirección.`;
    }

    return `https://wa.me/${fullPhone}?text=${encodeURIComponent(msg)}`;
}
