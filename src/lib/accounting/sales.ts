import { getVariantCost } from '@/lib/catalog/variantCost';
import { FIRST_DAY, INITIAL_DELIVERY_COSTS, type DeliveryRate } from '@/lib/config/accounting';
import { normalizeOrderStatus } from '@/lib/config/orderStatus';
import { formatDateKeyInStoreTz } from '@/lib/analytics/timezone';
import type { BankTotal, Debt, PaymentRow, Sale, SaleItem, SaleRow } from './types';

const VERIFIED = new Set(['verified', 'succeeded', 'completed']);
/** Con menos de un lempira de diferencia es redondeo, no deuda. */
const ROUNDING = 1;

const cents = (value: number) => Math.round(value * 100) / 100;
const one = <T>(value: T | T[] | null | undefined): T | null => (Array.isArray(value) ? value[0] : value) ?? null;
const sum = (values: number[]) => cents(values.reduce((total, value) => total + value, 0));

export const isVerified = (payment: PaymentRow) => VERIFIED.has(payment.status);
export const isUnconfirmed = (status: string) => normalizeOrderStatus(status) === 'pending_payment_50';
/** Una venta es un pedido con el anticipo confirmado que no se canceló. */
export const isSale = (status: string) => !isUnconfirmed(status) && normalizeOrderStatus(status) !== 'Cancelled';

/** Lo que costaba entregar ese día. */
export function deliveryRateOn(date: string, rates: DeliveryRate[]): DeliveryRate {
    const applied = rates.filter((rate) => rate.from <= date).sort((a, b) => b.from.localeCompare(a.from))[0];
    return applied ?? { ...INITIAL_DELIVERY_COSTS[0], from: FIRST_DAY };
}

function bankOf({ notes, method }: PaymentRow): string {
    return notes?.match(/Banco:\s*([^|]+)/i)?.[1].trim() || method?.trim() || 'Sin especificar';
}

function toItem(row: SaleRow['order_items'][number], share: number): SaleItem {
    const product = one(row.products);
    const unitCost = row.unit_cost ?? getVariantCost(row.product_variants);
    return {
        productId: product ? row.product_id ?? null : null,
        name: product?.name || row.item_label || 'Artículo libre',
        team: one(product?.teams)?.name ?? null,
        image: product?.image_url ?? null,
        quantity: row.quantity,
        revenue: cents((Number(row.unit_price) || 0) * row.quantity * share),
        cost: unitCost == null ? null : cents(Number(unitCost) * row.quantity),
    };
}

export function toSale(row: SaleRow, rates: DeliveryRate[]): Sale {
    const total = Number(row.total_amount) || 0;
    const discount = Number(row.discount_amount) || 0;
    const listed = sum(row.order_items.map((item) => (Number(item.unit_price) || 0) * item.quantity));
    const products = row.subtotal == null ? listed : Number(row.subtotal);
    const shippingCharged = Math.max(0, cents(total + discount - products));
    const items = row.order_items.map((item) => toItem(item, products > 0 ? Math.max(0, 1 - discount / products) : 1));

    const date = formatDateKeyInStoreTz(row.created_at);
    const rate = deliveryRateOn(date, rates);
    // Sin departamento se entregó en persona
    const deliveryCost = shippingCharged > 0 ? rate.charged : row.shipping_department ? rate.free : 0;
    const shirtsCost = sum(items.map((item) => item.cost ?? 0));
    const uncosted = sum(items.filter((item) => item.cost === null).map((item) => item.revenue));
    const verified = row.payments.filter(isVerified);

    return {
        id: row.id,
        date,
        status: row.status,
        customer: row.customer_name?.trim() || 'Sin nombre',
        channel: row.sales_channel || 'web',
        items,
        sold: cents(total + discount),
        shippingCharged,
        discount,
        total,
        shirtsCost,
        deliveryCost,
        uncosted,
        profit: cents(total - shirtsCost - deliveryCost - uncosted),
        collected: sum(verified.map((payment) => Number(payment.amount) || 0)),
        banks: [...new Set(verified.map(bankOf))],
    };
}

/** Lo que falta cobrar de cada pedido confirmado; primero lo que ya se entregó y después lo más viejo. */
export function toDebts(rows: Pick<SaleRow, 'id' | 'created_at' | 'status' | 'total_amount' | 'customer_name' | 'payments'>[]): Debt[] {
    const delivered = (debt: Debt) => (normalizeOrderStatus(debt.status) === 'completed' ? 0 : 1);
    return rows
        .filter((row) => isSale(row.status))
        .map((row) => {
            const paid = sum(row.payments.filter(isVerified).map((payment) => Number(payment.amount) || 0));
            return {
                orderId: row.id,
                customer: row.customer_name?.trim() || 'Sin nombre',
                status: row.status,
                date: formatDateKeyInStoreTz(row.created_at),
                paid,
                owed: cents((Number(row.total_amount) || 0) - paid),
            };
        })
        .filter((debt) => debt.owed >= ROUNDING)
        .sort((a, b) => delivered(a) - delivered(b) || a.date.localeCompare(b.date));
}

const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\s+/g, ' ');

/** A igual cantidad de veces, se prefiere el nombre que no está todo en mayúsculas. */
const shouting = (name: string) => Number(name === name.toUpperCase());

/** Junta «Banpaís» y «BANPAIS»: se escribieron distinto pero son el mismo banco. */
export function toBanks(payments: PaymentRow[]): BankTotal[] {
    const banks = new Map<string, BankTotal & { names: Map<string, number> }>();
    for (const payment of payments.filter(isVerified)) {
        const name = bankOf(payment);
        const bank = banks.get(plain(name)) ?? { name, amount: 0, payments: 0, names: new Map() };
        bank.amount = cents(bank.amount + (Number(payment.amount) || 0));
        bank.payments += 1;
        bank.names.set(name, (bank.names.get(name) ?? 0) + 1);
        banks.set(plain(name), bank);
    }
    return [...banks.values()]
        .map(({ names, ...bank }) => ({ ...bank, name: [...names].sort((a, b) => b[1] - a[1] || shouting(a[0]) - shouting(b[0]))[0][0] }))
        .sort((a, b) => b.amount - a.amount);
}
