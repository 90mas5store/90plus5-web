import { describe, expect, it } from 'vitest';
import { formatArrivalWindow, formatCutoff, getArrivalWindow, getNextCutoff } from '@/lib/config/orderCycle';
import { INITIAL_ORDER_POLICY as policy } from '@/lib/config/orderPolicy';

const iso = (date: Date) => date.toISOString().slice(0, 10);
/** Mediodía en Honduras (UTC-6) */
const noon = (day: string) => new Date(`${day}T18:00:00Z`);

describe('orderCycle', () => {
    it.each([
        ['2026-03-01', '2026-03-05'],
        ['2026-03-05', '2026-03-05'],
        ['2026-03-06', '2026-03-15'],
        ['2026-03-25', '2026-03-25'],
        ['2026-03-26', '2026-04-05'],
        ['2026-12-26', '2027-01-05'],
    ])('desde %s el próximo cierre es %s', (today, expected) => {
        expect(iso(getNextCutoff(policy, noon(today)))).toBe(expected);
    });

    it('usa el día de Honduras aunque en UTC ya sea el siguiente', () => {
        expect(iso(getNextCutoff(policy, new Date('2026-03-06T03:00:00Z')))).toBe('2026-03-05');
    });

    it('la llegada sale del cierre más el plazo publicado', () => {
        const { start, end } = getArrivalWindow(policy, noon('2026-12-26'));
        expect([iso(start), iso(end)]).toEqual(['2027-01-26', '2027-02-09']);
        expect(formatArrivalWindow(policy, noon('2026-12-26'))).toMatch(/26 ene.* – 9 feb/);
    });

    it('sigue los días y el plazo que ponga el admin', () => {
        const custom = { ...policy, cutoffDays: [10], leadTimeWeeks: { min: 2, max: 2 } };
        expect(iso(getNextCutoff(custom, noon('2026-03-11')))).toBe('2026-04-10');
        expect(iso(getArrivalWindow(custom, noon('2026-03-01')).end)).toBe('2026-03-24');
    });

    it('formatea el cierre', () => {
        expect(formatCutoff(getNextCutoff(policy, noon('2026-12-26')))).toBe('5 de Enero');
    });
});
