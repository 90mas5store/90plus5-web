import { MATCH_PROMO_CODE } from '@/lib/config/share';
import { isAutomatedAnalyticsEvent } from './exclusion';
import { recentMonths, storeMonth, type MonthlyEvent, type MonthlyOrder } from './monthlyFunnel';
import { isCancelledStatus } from './range';

export interface MatchdayRow {
    month: string;
    /** Visitas distintas que vieron el partido en cada lugar. */
    homeViews: number;
    productViews: number;
    clicks: number;
    /** Agregaron al carrito después de tocarlo, en la misma visita. */
    carts: number;
    couponOrders: number;
}

export type MatchdayEvent = MonthlyEvent & { metadata?: { spot?: string } | null };
export type MatchdayOrder = Pick<MonthlyOrder, 'created_at' | 'status'> & { discount_codes: { code: string } | null };

/** Cuánto aporta el Matchday, del mes más nuevo al más viejo. Espera los eventos en orden de fecha. */
export function buildMatchdayReport(events: MatchdayEvent[], orders: MatchdayOrder[], now: Date): MatchdayRow[] {
    const months = recentMonths(now);
    const buckets = new Map(
        months.map((month) => [month, { home: new Set<string>(), product: new Set<string>(), clicks: new Set<string>(), carts: new Set<string>() }])
    );

    for (const event of events) {
        const bucket = buckets.get(storeMonth(event.created_at));
        const session = event.session_id;
        if (!bucket || !session || isAutomatedAnalyticsEvent(event)) continue;
        if (event.event_type === 'matchday_view') bucket[event.metadata?.spot === 'ficha' ? 'product' : 'home'].add(session);
        if (event.event_type === 'matchday_click') bucket.clicks.add(session);
        if (event.event_type === 'add_to_cart' && bucket.clicks.has(session)) bucket.carts.add(session);
    }

    return months.map((month) => {
        const { home, product, clicks, carts } = buckets.get(month)!;
        return {
            month,
            homeViews: home.size,
            productViews: product.size,
            clicks: clicks.size,
            carts: carts.size,
            couponOrders: orders.filter(
                (order) =>
                    order.discount_codes?.code === MATCH_PROMO_CODE &&
                    !isCancelledStatus(order.status) &&
                    storeMonth(order.created_at) === month
            ).length,
        };
    });
}
