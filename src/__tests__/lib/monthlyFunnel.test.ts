import { describe, expect, it } from 'vitest';
import { buildMonthlyFunnel, recentMonths, type MonthlyEvent, type MonthlyOrder } from '@/lib/analytics/monthlyFunnel';

const NOW = new Date('2030-02-10T18:00:00Z');
const event = (event_type: string, session_id: string | null, created_at: string, extra = {}): MonthlyEvent => ({ event_type, session_id, created_at, ...extra });
const order = (created_at: string, customer_email: string | null, customer_phone: string | null = null, status = 'completed'): MonthlyOrder => ({ created_at, customer_email, customer_phone, status });

describe('tablero mensual', () => {
    it('muestra seis meses y cruza el año', () => {
        expect(recentMonths(NOW)).toEqual(['2030-02', '2030-01', '2029-12', '2029-11', '2029-10', '2029-09']);
    });

    it('cuenta visitas distintas, sin bots, en la hora de la tienda', () => {
        const [feb, jan] = buildMonthlyFunnel([
            event('page_view', 'a', '2030-02-05T12:00:00Z'),
            event('page_view', 'a', '2030-02-06T12:00:00Z'),
            event('add_to_cart', 'a', '2030-02-06T12:00:00Z'),
            event('page_view', 'bot', '2030-02-06T12:00:00Z', { country: 'US', city: 'Ashburn' }),
            event('page_view', null, '2030-02-06T12:00:00Z'),
            // 1 de febrero 03:00 UTC todavía es enero en Honduras
            event('page_view', 'b', '2030-02-01T03:00:00Z'),
        ], [], NOW);
        expect(feb).toMatchObject({ visits: 1, carts: 1, checkouts: 0 });
        expect(jan.visits).toBe(1);
    });

    it('reconoce a quien vuelve por correo o teléfono, y su primera compra puede ser vieja', () => {
        const [feb, jan] = buildMonthlyFunnel([], [
            order('2030-02-03T12:00:00Z', 'ANA@example.com '),
            order('2029-01-03T12:00:00Z', 'ana@example.com'),
            order('2030-01-03T12:00:00Z', 'luis@example.com', '+504 9999-9999'),
            order('2030-02-04T12:00:00Z', null, '99999999'),
            order('2030-02-05T12:00:00Z', 'eva@example.com'),
            order('2030-02-06T12:00:00Z', 'eva@example.com', null, 'Cancelled'),
            order('2030-02-07T12:00:00Z', null),
        ], NOW);
        expect(feb).toMatchObject({ orders: 4, buyers: 3, repeatBuyers: 2 });
        expect(jan).toMatchObject({ orders: 1, buyers: 1, repeatBuyers: 0 });
    });
});
