/** Períodos de Contabilidad. Trabaja con días «YYYY-MM-DD» del calendario de la tienda, sin horas. */

export type PeriodUnit = 'day' | 'week' | 'month' | 'year' | 'custom';

export interface Period {
    unit: PeriodUnit;
    start: string;
    end: string;
}

const DAY_MS = 86_400_000;
const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

const toDate = (key: string) => new Date(`${key}T00:00:00Z`);
const toKey = (date: Date) => date.toISOString().slice(0, 10);
const monthOf = (year: number, month: number): [string, string] => [
    toKey(new Date(Date.UTC(year, month, 1))),
    toKey(new Date(Date.UTC(year, month + 1, 0))),
];

export const addDays = (key: string, days: number) => toKey(new Date(toDate(key).getTime() + days * DAY_MS));
const daysBetween = (start: string, end: string) => Math.round((toDate(end).getTime() - toDate(start).getTime()) / DAY_MS);

/** El período de esa medida que termina hoy o lo contiene. */
export function currentPeriod(unit: Exclude<PeriodUnit, 'custom'>, today: string): Period {
    const date = toDate(today);
    const year = date.getUTCFullYear();
    if (unit === 'day') return { unit, start: today, end: today };
    if (unit === 'week') return { unit, start: addDays(today, -6), end: today };
    if (unit === 'year') return { unit, start: `${year}-01-01`, end: `${year}-12-31` };
    const [start, end] = monthOf(year, date.getUTCMonth());
    return { unit, start, end };
}

/** El mismo tramo, corrido hacia atrás (-1) o hacia adelante (1). */
export function shiftPeriod(period: Period, steps: number): Period {
    const start = toDate(period.start);
    if (period.unit === 'month') {
        const [first, last] = monthOf(start.getUTCFullYear(), start.getUTCMonth() + steps);
        return { unit: 'month', start: first, end: last };
    }
    if (period.unit === 'year') {
        const year = start.getUTCFullYear() + steps;
        return { unit: 'year', start: `${year}-01-01`, end: `${year}-12-31` };
    }
    const length = (daysBetween(period.start, period.end) + 1) * steps;
    return { unit: period.unit, start: addDays(period.start, length), end: addDays(period.end, length) };
}

/** Contra qué se compara. Si el período va por la mitad, solo cuenta los mismos días del anterior. */
export function comparisonPeriod(period: Period, today: string): Period {
    const previous = shiftPeriod(period, -1);
    if (today < period.start || today >= period.end) return previous;
    const sameDay = addDays(previous.start, daysBetween(period.start, today));
    return { ...previous, end: sameDay < previous.end ? sameDay : previous.end };
}

export function isValidPeriod({ start, end }: Pick<Period, 'start' | 'end'>): boolean {
    const real = (key: string) => DATE_KEY.test(key) && !isNaN(toDate(key).getTime()) && toKey(toDate(key)) === key;
    return real(start) && real(end) && start <= end;
}

const format = (key: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('es-HN', { ...options, timeZone: 'UTC' }).format(toDate(key));
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export const formatDay = (key: string) => format(key, { day: 'numeric', month: 'short' });

export function periodLabel(period: Period, today: string): string {
    const { unit, start, end } = period;
    const current = unit !== 'custom' && currentPeriod(unit, today).start === start;
    if (unit === 'day') return current ? 'Hoy' : format(start, { day: 'numeric', month: 'short', year: 'numeric' });
    if (unit === 'week' && current) return 'Últimos 7 días';
    if (unit === 'month') return current ? 'Este mes' : capital(format(start, { month: 'long', year: 'numeric' }));
    if (unit === 'year') return current ? 'Este año' : start.slice(0, 4);
    const year = end.slice(0, 4);
    return `${formatDay(start)}${start.slice(0, 4) === year ? '' : ` ${start.slice(0, 4)}`} – ${formatDay(end)} ${year}`;
}

const PREVIOUS: Record<PeriodUnit, string> = {
    day: 'el día anterior',
    week: 'los 7 días anteriores',
    month: 'el mes anterior',
    year: 'el año anterior',
    custom: 'el período anterior',
};

/** «el mes anterior», o «el mes anterior a esta altura» cuando el período no ha terminado. */
export function comparisonLabel(period: Period, today: string): string {
    const unfinished = period.unit !== 'custom' && today >= period.start && today < period.end;
    return `${PREVIOUS[period.unit]}${unfinished ? ' a esta altura' : ''}`;
}
