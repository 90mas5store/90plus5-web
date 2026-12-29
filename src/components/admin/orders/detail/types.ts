import type { WithVariantCost } from '@/lib/catalog/variantCost';
import { normalizeOrderStatus, ORDER_STATUS_LABELS, ORDER_STATUS_SEQUENCE } from '@/lib/config/orderStatus';

export interface OrderDetailItem {
    id: string;
    quantity: number;
    received_quantity?: number | null;
    unit_price: number;
    unit_cost?: number | null;
    item_label?: string | null;
    personalization_type?: string | null;
    custom_name?: string | null;
    custom_number?: string | number | null;
    patch_id?: string | null;
    product_id?: string | null;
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

/** Cuentas del pedido. Solo suman los pagos verificados. */
export interface OrderMoney {
    subtotal: number;
    discount: number;
    shipping: number;
    total: number;
    paid: number;
    /** Lo que falta cobrar. */
    due: number;
    /** Lo que pagó de más. */
    credit: number;
    settled: boolean;
}

export interface LifecycleStep {
    key: string;
    label: string;
}

const ORDER_LIFECYCLE_STEPS: LifecycleStep[] = ORDER_STATUS_SEQUENCE.map((key) => ({
    key,
    label: ORDER_STATUS_LABELS[key],
}));

const IMMEDIATE_LIFECYCLE_STEPS: LifecycleStep[] = [
    { key: 'ready_for_delivery', label: 'Por entregar' },
    { key: 'shipped_to_costumer', label: 'En camino' },
    { key: 'completed', label: 'Entregado' },
];

export const lifecycleSteps = (fulfillmentType?: string | null) => (fulfillmentType === 'inmediata' ? IMMEDIATE_LIFECYCLE_STEPS : ORDER_LIFECYCLE_STEPS);

export const VERIFIED_PAYMENT_STATUSES = ['verified', 'succeeded', 'completed'];

export { normalizeOrderStatus };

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

/** Se puede volver atrás o avanzar un paso, no saltarse etapas. */
export function isStepReachable({ status, fulfillment_type }: Pick<OrderDetailData, 'status' | 'fulfillment_type'>, key: string, settled: boolean): boolean {
    const steps = lifecycleSteps(fulfillment_type);
    const current = steps.findIndex((step) => step.key === normalizeOrderStatus(status));
    if (isCancelledOrder(status) || current === -1) return true;
    if (steps.findIndex((step) => step.key === key) <= current + 1) return true;
    return settled && steps[current].key === 'ready_for_delivery' && key === 'shipped_to_costumer';
}

const cents = (amount: number) => Math.round(amount * 100) / 100;

export function getOrderMoney({ subtotal, discount_amount, total_amount, payments }: Pick<OrderDetailData, 'subtotal' | 'discount_amount' | 'total_amount' | 'payments'>): OrderMoney {
    const total = Number(total_amount) || 0;
    const items = Number(subtotal) || 0;
    const discount = Number(discount_amount) || 0;
    const paid = cents((payments || []).filter(({ status }) => VERIFIED_PAYMENT_STATUSES.includes(status)).reduce((sum, { amount }) => sum + (Number(amount) || 0), 0));
    const due = Math.max(0, cents(total - paid));
    return {
        subtotal: items,
        discount,
        shipping: Math.max(0, cents(total + discount - items)),
        total,
        paid,
        due,
        credit: Math.max(0, cents(paid - total)),
        settled: due <= 0.01 && total > 0,
    };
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
