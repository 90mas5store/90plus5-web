import { getStoreDateParts } from '@/lib/analytics/timezone';
import type { OrderPolicy } from './orderPolicy';

/**
 * Ciclo de pedidos: próximo cierre y ventana de llegada, según las reglas del admin.
 *
 * Los cálculos usan el día calendario de Honduras, representado como
 * medianoche UTC, para que servidor y navegador den siempre la misma fecha.
 */

const DAYS_PER_WEEK = 7;

/** Próximo día de cierre (el mismo día cuenta como abierto). */
export function getNextCutoff({ cutoffDays }: OrderPolicy, now: Date = new Date()): Date {
    const { year, month, day } = getStoreDateParts(now);
    const next = cutoffDays.find((d) => day <= d);
    return next !== undefined
        ? new Date(Date.UTC(year, month - 1, next))
        : new Date(Date.UTC(year, month, cutoffDays[0]));
}

/** Días que faltan para el próximo cierre. 0 es hoy. */
export function daysUntilCutoff(policy: OrderPolicy, now: Date = new Date()): number {
    const { year, month, day } = getStoreDateParts(now);
    return Math.round((getNextCutoff(policy, now).getTime() - Date.UTC(year, month - 1, day)) / 86_400_000);
}

/** Llegada estimada: el cierre más el plazo configurado. */
export function getArrivalWindow(policy: OrderPolicy, now: Date = new Date()): { start: Date; end: Date } {
    const cutoff = getNextCutoff(policy, now);
    const plusWeeks = (weeks: number) => {
        const date = new Date(cutoff);
        date.setUTCDate(date.getUTCDate() + weeks * DAYS_PER_WEEK);
        return date;
    };
    return { start: plusWeeks(policy.leadTimeWeeks.min), end: plusWeeks(policy.leadTimeWeeks.max) };
}

/** "5 de Enero" */
export function formatCutoff(cutoff: Date): string {
    const month = new Intl.DateTimeFormat('es-HN', { month: 'long', timeZone: 'UTC' }).format(cutoff);
    return `${cutoff.getUTCDate()} de ${month.charAt(0).toUpperCase()}${month.slice(1)}`;
}

/** "26 ene – 9 feb" */
export function formatArrivalWindow(policy: OrderPolicy, now: Date = new Date()): string {
    const { start, end } = getArrivalWindow(policy, now);
    const fmt = new Intl.DateTimeFormat('es-HN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
    return `${fmt.format(start)} – ${fmt.format(end)}`;
}
