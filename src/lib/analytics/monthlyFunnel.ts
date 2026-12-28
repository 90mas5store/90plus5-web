import { isAutomatedAnalyticsEvent } from './exclusion';
import { isCancelledStatus } from './range';
import { getStoreDateParts } from './timezone';

export const MONTHS_SHOWN = 6;

export interface MonthlyRow {
    /** "2026-08" */
    month: string;
    visits: number;
    productViews: number;
    carts: number;
    checkouts: number;
    orders: number;
    buyers: number;
    /** Compradores del mes que ya habían comprado antes. */
    repeatBuyers: number;
}

export type MonthlyEvent = Parameters<typeof isAutomatedAnalyticsEvent>[0] & {
    event_type: string;
    session_id: string | null;
    created_at: string;
};

export interface MonthlyOrder {
    created_at: string;
    status: string | null;
    customer_email: string | null;
    customer_phone: string | null;
}

/** "2026-08", en la hora de la tienda. */
export const storeMonth = (iso: string): string => {
    const { year, month } = getStoreDateParts(new Date(iso));
    return `${year}-${String(month).padStart(2, '0')}`;
};

/** Los últimos meses de la tienda, del más nuevo al más viejo. */
export function recentMonths(now: Date, count = MONTHS_SHOWN): string[] {
    const { year, month } = getStoreDateParts(now);
    return Array.from({ length: count }, (_, i) => new Date(Date.UTC(year, month - 1 - i, 1)).toISOString().slice(0, 7));
}

const EVENT_COLUMN = {
    page_view: 'visits',
    product_view: 'productViews',
    add_to_cart: 'carts',
    checkout_start: 'checkouts',
} as const;

/**
 * Embudo por mes. Cada etapa cuenta visitas distintas, no clics.
 * `orders` debe traer TODOS los pedidos: para saber quién repite hay que conocer su primera compra.
 */
export function buildMonthlyFunnel(events: MonthlyEvent[], orders: MonthlyOrder[], now: Date): MonthlyRow[] {
    const months = recentMonths(now);
    const sessions = new Map(months.map((month) => [month, { visits: new Set(), productViews: new Set(), carts: new Set(), checkouts: new Set() }]));

    for (const event of events) {
        const column = EVENT_COLUMN[event.event_type as keyof typeof EVENT_COLUMN];
        const bucket = column && sessions.get(storeMonth(event.created_at));
        if (!bucket || !event.session_id || isAutomatedAnalyticsEvent(event)) continue;
        bucket[column].add(event.session_id);
    }

    const sales = new Map(months.map((month) => [month, { orders: 0, buyers: new Set<string>(), repeat: new Set<string>() }]));
    const known = new Set<string>();
    const valid = orders
        .filter(({ status }) => !isCancelledStatus(status))
        .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));

    for (const order of valid) {
        // Las ventas por WhatsApp pueden no tener correo: ahí identifica el teléfono
        const phone = order.customer_phone?.replace(/\D/g, '').slice(-8);
        const email = order.customer_email?.includes('@') ? order.customer_email.trim().toLowerCase() : '';
        const keys = [email, phone].filter((key): key is string => Boolean(key));
        const bucket = sales.get(storeMonth(order.created_at));
        if (bucket) {
            bucket.orders++;
            if (keys.length > 0) {
                bucket.buyers.add(keys[0]);
                if (keys.some((key) => known.has(key))) bucket.repeat.add(keys[0]);
            }
        }
        keys.forEach((key) => known.add(key));
    }

    return months.map((month) => {
        const visit = sessions.get(month)!;
        const sale = sales.get(month)!;
        return {
            month,
            visits: visit.visits.size,
            productViews: visit.productViews.size,
            carts: visit.carts.size,
            checkouts: visit.checkouts.size,
            orders: sale.orders,
            buyers: sale.buyers.size,
            repeatBuyers: sale.repeat.size,
        };
    });
}
