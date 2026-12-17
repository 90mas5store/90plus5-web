import { SITE_CONFIG } from '@/lib/config/site';
import { HONDURAS_TIMEZONE } from '@/lib/utils';

export interface QuickSaleLine {
    label: string;
    quantity: number;
    unitPrice: number;
    unitCost?: number | null;
}

export interface QuickSaleTotals {
    subtotal: number;
    discount: number;
    shipping: number;
    total: number;
    productCost: number;
    paid: number;
    remaining: number;
    profit: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Calcula los totales de una venta rápida con la misma fórmula que usa contabilidad:
 * total = max(0, subtotal - descuento) + envío.
 */
export function computeQuickSaleTotals(params: {
    lines: QuickSaleLine[];
    discount?: number;
    shipping?: number;
    paid?: number;
}): QuickSaleTotals {
    const subtotal = round2(params.lines.reduce((s, l) => s + (l.unitPrice || 0) * (l.quantity || 0), 0));
    const discount = round2(Math.min(Math.max(0, params.discount || 0), subtotal));
    const shipping = round2(Math.max(0, params.shipping || 0));
    const total = round2(subtotal - discount + shipping);
    const productCost = round2(params.lines.reduce((s, l) => s + (l.unitCost || 0) * (l.quantity || 0), 0));
    const paid = round2(Math.max(0, params.paid || 0));
    const remaining = round2(Math.max(0, total - paid));
    const profit = round2(total - productCost);
    return { subtotal, discount, shipping, total, productCost, paid, remaining, profit };
}

const money = (n: number) => `L ${n.toLocaleString('es-HN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

/**
 * Recibo en texto plano listo para enviar por WhatsApp.
 */
export function buildQuickSaleReceipt(params: {
    orderRef: string;
    customerName: string;
    lines: QuickSaleLine[];
    totals: QuickSaleTotals;
    deliveryLabel: string;
}): string {
    const firstName = params.customerName.trim().split(/\s+/)[0] || '';
    const rows = params.lines.map((l) => `• ${l.label}${l.quantity > 1 ? ` x${l.quantity}` : ''} — ${money(l.unitPrice * l.quantity)}`);
    const t = params.totals;

    const parts = [
        `¡Gracias por tu compra${firstName ? `, ${firstName}` : ''}! 🙌`,
        `*${SITE_CONFIG.name}* · Pedido #${params.orderRef}`,
        '',
        ...rows,
    ];
    if (t.discount > 0) parts.push(`Descuento: -${money(t.discount)}`);
    if (t.shipping > 0) parts.push(`Envío: ${money(t.shipping)}`);
    parts.push(`*Total: ${money(t.total)}*`);
    if (t.paid > 0) parts.push(`Pagado: ${money(t.paid)}`);
    parts.push(t.remaining > 0.01 ? `Saldo pendiente: ${money(t.remaining)}` : '✅ Pagado al 100%');
    parts.push(`Estado: ${params.deliveryLabel}`);

    return parts.join('\n');
}

/**
 * Fecha de venta: si es hoy usa la hora actual; si es retroactiva fija el mediodía (UTC-6)
 * para que caiga en el día correcto en reportes de Honduras.
 */
export function resolveSaleTimestamp(saleDate: string, now: Date = new Date()): string {
    const todayHn = new Intl.DateTimeFormat('en-CA', { timeZone: HONDURAS_TIMEZONE }).format(now);
    if (saleDate >= todayHn) return now.toISOString();
    return new Date(`${saleDate}T12:00:00-06:00`).toISOString();
}
