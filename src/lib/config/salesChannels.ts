/**
 * Canales de venta y tipos de cumplimiento de pedidos.
 * Única fuente para el admin (venta rápida, listados, contabilidad).
 * Debe coincidir con los CHECK de `orders.sales_channel` / `orders.fulfillment_type`.
 */
export const SALES_CHANNELS = [
    { value: 'web', label: 'Web' },
    { value: 'whatsapp', label: 'WhatsApp' },
    { value: 'instagram', label: 'Instagram' },
    { value: 'presencial', label: 'En persona' },
] as const;

export type SalesChannel = (typeof SALES_CHANNELS)[number]['value'];

/** Canales que se pueden elegir al registrar una venta manual (todo excepto la web). */
export const MANUAL_SALES_CHANNELS = SALES_CHANNELS.filter((c) => c.value !== 'web');

export const DEFAULT_MANUAL_SALES_CHANNEL: SalesChannel = 'whatsapp';

export const FULFILLMENT_TYPES = [
    { value: 'preorder', label: 'Bajo pedido' },
    { value: 'inmediata', label: 'Entrega inmediata' },
] as const;

export type FulfillmentType = (typeof FULFILLMENT_TYPES)[number]['value'];

/**
 * Estados de entrega posibles al registrar una venta de entrega inmediata.
 * Se mapean a estados existentes del ciclo de vida del pedido.
 */
export const QUICK_SALE_DELIVERY_STATUSES = [
    { value: 'completed', label: 'Entregado' },
    { value: 'shipped_to_costumer', label: 'En camino' },
    { value: 'ready_for_delivery', label: 'Por entregar' },
] as const;

export type QuickSaleDeliveryStatus = (typeof QUICK_SALE_DELIVERY_STATUSES)[number]['value'];

export function getSalesChannelLabel(channel?: string | null): string {
    return SALES_CHANNELS.find((c) => c.value === channel)?.label || 'Web';
}

export function isImmediateFulfillment(type?: string | null): boolean {
    return type === 'inmediata';
}
