import type { AnalyticsRange } from '@/lib/analytics/types';

/** Parámetros de la integración con la API de Google Search Console. Única fuente. */
export const SEARCH_CONSOLE = {
    apiBase: 'https://www.googleapis.com/webmasters/v3',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    /** Solo lectura: la tienda nunca modifica nada en la cuenta de Google. */
    scope: 'https://www.googleapis.com/auth/webmasters.readonly',
    /** Google fecha los datos en hora del Pacífico. */
    timeZone: 'America/Los_Angeles',
    /** Días que Google tarda en publicar datos definitivos. */
    dataDelayDays: 3,
    cacheSeconds: 3600,
    timeoutMs: 15_000,
    /** Filas pedidas a Google para detectar oportunidades. */
    fetchRows: 1000,
    /** Filas mostradas en cada lista. */
    displayRows: 10,
    /** Consultas cerca de la primera página: posición media entre estos valores. */
    opportunity: { minPosition: 5, maxPosition: 20, minImpressions: 10 },
    consoleUrl: 'https://search.google.com/search-console',
    credentialsEnvVar: 'GOOGLE_SEARCH_CONSOLE_CREDENTIALS',
} as const;

/** Días por rango. Google conserva unos 16 meses de historial. */
export const SEARCH_CONSOLE_RANGE_DAYS: Record<Exclude<AnalyticsRange, 'today'>, number> = {
    '7d': 7,
    '30d': 30,
    all: 480,
};
