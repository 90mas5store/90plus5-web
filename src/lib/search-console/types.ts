export interface SearchMetrics {
    clicks: number;
    impressions: number;
    /** Porcentaje 0-100. */
    ctr: number;
    position: number;
}

export interface SearchRow extends SearchMetrics {
    key: string;
}

export interface SearchTrendPoint {
    /** 'YYYY-MM-DD' (por día) o 'YYYY-MM' (por mes). */
    period: string;
    clicks: number;
    impressions: number;
}

export interface SearchSitemap {
    path: string;
    lastDownloaded: string | null;
    isPending: boolean;
    errors: number;
    warnings: number;
    submittedUrls: number;
}

export interface SearchConsoleReport {
    property: string;
    startDate: string;
    endDate: string;
    totals: SearchMetrics;
    previousTotals: SearchMetrics | null;
    trend: SearchTrendPoint[];
    topQueries: SearchRow[];
    opportunities: SearchRow[];
    topPages: SearchRow[];
    /** null si Google no devolvió el estado de los sitemaps. */
    sitemaps: SearchSitemap[] | null;
}

export type SearchConsoleResponse =
    | { status: 'ready'; report: SearchConsoleReport }
    | { status: 'not_configured' }
    | { status: 'invalid_credentials' }
    | { status: 'api_disabled' }
    | { status: 'no_access'; serviceAccountEmail: string };
