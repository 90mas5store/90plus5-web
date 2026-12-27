import { formatDateKeyInStoreTz } from '@/lib/analytics/timezone';
import type { AnalyticsRange } from '@/lib/analytics/types';
import { SEARCH_CONSOLE, SEARCH_CONSOLE_RANGE_DAYS } from '@/lib/config/searchConsole';
import type { SearchMetrics, SearchRow, SearchSitemap, SearchTrendPoint } from './types';

export type SearchConsoleRange = Exclude<AnalyticsRange, 'today'>;

export interface RawSearchRow {
    keys?: string[];
    clicks?: number;
    impressions?: number;
    ctr?: number;
    position?: number;
}

export interface RawSitemap {
    path?: string;
    lastDownloaded?: string;
    isPending?: boolean;
    /** Google serializa los enteros de 64 bits como texto. */
    errors?: string | number;
    warnings?: string | number;
    contents?: { submitted?: string | number }[];
}

export interface RawSite {
    siteUrl?: string;
    permissionLevel?: string;
}

const MAX_DAILY_POINTS = 45;

export function normalizeSearchConsoleRange(raw?: string | null): SearchConsoleRange {
    return raw && Object.hasOwn(SEARCH_CONSOLE_RANGE_DAYS, raw) ? (raw as SearchConsoleRange) : '7d';
}

export function shiftDateKey(dateKey: string, days: number): string {
    const date = new Date(`${dateKey}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
}

/** Ventana de días con datos definitivos y su período anterior equivalente. */
export function getSearchConsoleWindow(range: SearchConsoleRange, now: Date = new Date()) {
    const days = SEARCH_CONSOLE_RANGE_DAYS[range];
    const today = formatDateKeyInStoreTz(now, SEARCH_CONSOLE.timeZone);
    const endDate = shiftDateKey(today, -SEARCH_CONSOLE.dataDelayDays);
    const startDate = shiftDateKey(endDate, -(days - 1));
    const previous =
        range === 'all'
            ? null
            : { startDate: shiftDateKey(startDate, -days), endDate: shiftDateKey(startDate, -1) };
    return { startDate, endDate, previous };
}

/** Elige la propiedad del dominio: primero la de dominio, luego la https canónica. */
export function pickProperty(sites: RawSite[], domain: string): string | null {
    const candidates = sites
        .filter((site) => site.permissionLevel !== 'siteUnverifiedUser')
        .map((site) => site.siteUrl ?? '');

    const preferred = [
        `sc-domain:${domain}`,
        `https://${domain}/`,
        `https://www.${domain}/`,
    ];
    return preferred.find((url) => candidates.includes(url)) ?? null;
}

export function toMetrics(row?: RawSearchRow): SearchMetrics {
    return {
        clicks: row?.clicks ?? 0,
        impressions: row?.impressions ?? 0,
        ctr: Math.round((row?.ctr ?? 0) * 1000) / 10,
        position: Math.round((row?.position ?? 0) * 10) / 10,
    };
}

export function toRows(rows: RawSearchRow[] = []): SearchRow[] {
    return rows.map((row) => ({ key: row.keys?.[0] ?? '', ...toMetrics(row) }));
}

/** Consultas con demanda real que están a un empujón de los primeros resultados. */
export function findOpportunities(rows: SearchRow[]): SearchRow[] {
    const { minPosition, maxPosition, minImpressions } = SEARCH_CONSOLE.opportunity;
    return rows
        .filter(
            (row) =>
                row.position >= minPosition &&
                row.position <= maxPosition &&
                row.impressions >= minImpressions
        )
        .sort((a, b) => b.impressions - a.impressions)
        .slice(0, SEARCH_CONSOLE.displayRows);
}

/**
 * Serie temporal. Google omite los días sin datos, así que se rellenan con cero.
 * Los períodos largos se agrupan por mes para que la gráfica sea legible.
 */
export function buildTrend(rows: RawSearchRow[], startDate: string, endDate: string): SearchTrendPoint[] {
    if (rows.length === 0) return [];

    const byDate = new Map(rows.map((row) => [row.keys?.[0] ?? '', row]));
    const daily: SearchTrendPoint[] = [];
    for (let day = startDate; day <= endDate; day = shiftDateKey(day, 1)) {
        const row = byDate.get(day);
        daily.push({ period: day, clicks: row?.clicks ?? 0, impressions: row?.impressions ?? 0 });
    }
    if (daily.length <= MAX_DAILY_POINTS) return daily;

    const byMonth = new Map<string, SearchTrendPoint>();
    const firstWithData = daily.findIndex((point) => point.impressions > 0);
    for (const point of daily.slice(Math.max(firstWithData, 0))) {
        const period = point.period.slice(0, 7);
        const month = byMonth.get(period) ?? { period, clicks: 0, impressions: 0 };
        month.clicks += point.clicks;
        month.impressions += point.impressions;
        byMonth.set(period, month);
    }
    return Array.from(byMonth.values());
}

export function toSitemaps(raw: RawSitemap[] = []): SearchSitemap[] {
    return raw.map((sitemap) => ({
        path: sitemap.path ?? '',
        lastDownloaded: sitemap.lastDownloaded ?? null,
        isPending: Boolean(sitemap.isPending),
        errors: Number(sitemap.errors ?? 0),
        warnings: Number(sitemap.warnings ?? 0),
        submittedUrls: (sitemap.contents ?? []).reduce((sum, item) => sum + Number(item.submitted ?? 0), 0),
    }));
}
