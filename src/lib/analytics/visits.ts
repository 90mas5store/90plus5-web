import { resolveEventSource } from './eventsAggregator';

/** Conteo anónimo: totales por día y canal. Funciona sin permiso porque no guarda nada de la persona. */
export interface DailyVisits {
    day: string;
    source: string;
    visits: number;
}

export interface VisitsReport {
    /** Primer día con conteo; null si todavía no hay. */
    since: string | null;
    total: number;
    /** Promedio de los días completos: hoy no entra porque va a medias. */
    dailyAverage: number | null;
    days: { day: string; visits: number }[];
    sources: { source: string; visits: number }[];
}

const DIRECT = 'Directo o sin dato';
const OTHER = 'Otros enlaces';
const CHANNELS: readonly string[] = ['Instagram', 'Facebook', 'TikTok', 'WhatsApp', 'Google'];

/** Lista cerrada de canales: un enlace raro nunca llega a guardarse tal cual. */
export function visitSource(referrer: string | null | undefined, utmSource: string | null | undefined, host: string): string {
    const { source, isExternal } = resolveEventSource(referrer, { utm_source: utmSource }, host);
    if (!isExternal) return DIRECT;
    return CHANNELS.includes(source) ? source : OTHER;
}

/** `days` son las fechas a mostrar, de la más vieja a hoy. `since` es el primer día con conteo. */
export function buildVisitsReport(rows: DailyVisits[], days: string[], since: string | null): VisitsReport {
    const byDay = new Map<string, number>();
    const bySource = new Map<string, number>();
    for (const { day, source, visits } of rows) {
        byDay.set(day, (byDay.get(day) ?? 0) + visits);
        bySource.set(source, (bySource.get(source) ?? 0) + visits);
    }
    // Antes del primer conteo no hubo cero visitas: no se contaban
    const counted = since ? days.filter((day) => day >= since).map((day) => ({ day, visits: byDay.get(day) ?? 0 })) : [];
    // El primer día también va a medias: el conteo empezó a cualquier hora
    const complete = counted.slice(0, -1).filter(({ day }) => day !== since);
    return {
        since,
        total: rows.reduce((sum, { visits }) => sum + visits, 0),
        dailyAverage: complete.length > 0 ? Math.round(complete.reduce((sum, { visits }) => sum + visits, 0) / complete.length) : null,
        days: counted,
        sources: Array.from(bySource, ([source, visits]) => ({ source, visits })).sort((a, b) => b.visits - a.visits),
    };
}
