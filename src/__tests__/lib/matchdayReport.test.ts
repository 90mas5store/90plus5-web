import { expect, it } from 'vitest';
import { buildMatchdayReport, type MatchdayEvent, type MatchdayOrder } from '@/lib/analytics/matchdayReport';
import { MATCH_PROMO_CODE } from '@/lib/config/share';

const NOW = new Date('2030-02-10T18:00:00Z');
const at = '2030-02-05T12:00:00Z';
const event = (event_type: string, session_id: string, spot?: string): MatchdayEvent => ({ event_type, session_id, created_at: at, metadata: { spot } });
const order = (code: string | null, status = 'completed'): MatchdayOrder => ({ created_at: at, status, discount_codes: code ? { code } : null });

it('cuenta visitas por lugar y solo los carritos que vinieron después de tocar el partido', () => {
    const [feb] = buildMatchdayReport(
        [
            event('add_to_cart', 'antes'),
            event('matchday_view', 'a', 'portada'),
            event('matchday_view', 'a', 'portada'),
            event('matchday_view', 'b', 'ficha'),
            event('matchday_click', 'b', 'ficha'),
            event('matchday_click', 'antes', 'portada'),
            event('add_to_cart', 'a'),
            event('add_to_cart', 'b'),
        ],
        [order(MATCH_PROMO_CODE), order(MATCH_PROMO_CODE, 'Cancelled'), order('OTRO'), order(null)],
        NOW
    );
    expect(feb).toEqual({ month: '2030-02', homeViews: 1, productViews: 1, clicks: 2, carts: 1, couponOrders: 1 });
});
