import { unstable_cache } from 'next/cache';
import { SEARCH_CONSOLE } from '@/lib/config/searchConsole';
import { SITE_CONFIG } from '@/lib/config/site';
import { createSearchConsoleClient, readCredentials, SearchConsoleError } from './client.server';
import {
    buildTrend,
    findOpportunities,
    getSearchConsoleWindow,
    pickProperty,
    toMetrics,
    toRows,
    toSitemaps,
    type SearchConsoleRange,
} from './transform';
import type { SearchConsoleReport, SearchConsoleResponse } from './types';

export async function buildSearchConsoleReport(
    range: SearchConsoleRange,
    now: Date = new Date()
): Promise<SearchConsoleReport> {
    const client = await createSearchConsoleClient(readCredentials());

    const property = pickProperty(await client.listSites(), SITE_CONFIG.domain);
    if (!property) {
        throw new SearchConsoleError('no_access', `Sin acceso a ninguna propiedad de ${SITE_CONFIG.domain}`);
    }

    const { startDate, endDate, previous } = getSearchConsoleWindow(range, now);
    const period = { startDate, endDate };
    const rowLimit = SEARCH_CONSOLE.fetchRows;

    const [totals, previousTotals, byDate, byQuery, byPage, sitemaps] = await Promise.all([
        client.query(property, period),
        previous ? client.query(property, previous) : null,
        client.query(property, { ...period, dimensions: ['date'], rowLimit }),
        client.query(property, { ...period, dimensions: ['query'], rowLimit }),
        client.query(property, { ...period, dimensions: ['page'], rowLimit: SEARCH_CONSOLE.displayRows }),
        // El estado del sitemap es complementario: si falla, el resto del reporte sigue siendo útil.
        client.listSitemaps(property).catch((error) => {
            console.warn('[search-console] sitemaps:', error instanceof Error ? error.message : error);
            return null;
        }),
    ]);

    const queries = toRows(byQuery);
    return {
        property,
        startDate,
        endDate,
        totals: toMetrics(totals[0]),
        previousTotals: previousTotals ? toMetrics(previousTotals[0]) : null,
        trend: buildTrend(byDate, startDate, endDate),
        topQueries: queries.slice(0, SEARCH_CONSOLE.displayRows),
        opportunities: findOpportunities(queries),
        topPages: toRows(byPage),
        sitemaps: sitemaps ? toSitemaps(sitemaps) : null,
    };
}

/** Los datos de Google cambian una vez al día. Los errores no se guardan en caché. */
const getCachedReport = unstable_cache(
    (range: SearchConsoleRange) => buildSearchConsoleReport(range),
    ['search-console-report'],
    { revalidate: SEARCH_CONSOLE.cacheSeconds }
);

/** Reporte listo para el admin; los problemas de configuración son estados, no errores. */
export async function getSearchConsoleResponse(range: SearchConsoleRange): Promise<SearchConsoleResponse> {
    try {
        const credentials = readCredentials();
        try {
            return { status: 'ready', report: await getCachedReport(range) };
        } catch (error) {
            if (error instanceof SearchConsoleError && error.code === 'no_access') {
                return { status: 'no_access', serviceAccountEmail: credentials.client_email };
            }
            throw error;
        }
    } catch (error) {
        if (error instanceof SearchConsoleError) {
            const { code } = error;
            if (code === 'not_configured' || code === 'invalid_credentials' || code === 'api_disabled') {
                return { status: code };
            }
        }
        throw error;
    }
}
