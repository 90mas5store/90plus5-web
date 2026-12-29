import type { NextRequest } from 'next/server';
import { ANALYTICS_EXCLUSION_COOKIE_KEY, isBotUserAgent, isDataCenterBotLocation } from './exclusion';
import { extractGeoFromRequest } from './geo';

/** Bots, centros de datos y aparatos del equipo: no son clientes y no se cuentan. */
export function isIgnoredRequest(request: NextRequest): boolean {
    const { country, city } = extractGeoFromRequest(request);
    return (
        request.cookies.get(ANALYTICS_EXCLUSION_COOKIE_KEY)?.value === 'true' ||
        request.headers.get('x-ignore-analytics') === 'true' ||
        isBotUserAgent(request.headers.get('user-agent')) ||
        isDataCenterBotLocation(country, city)
    );
}
