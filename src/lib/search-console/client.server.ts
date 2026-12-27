import { createSign } from 'node:crypto';
import { SEARCH_CONSOLE } from '@/lib/config/searchConsole';
import type { RawSearchRow, RawSite, RawSitemap } from './transform';

export interface ServiceAccountCredentials {
    client_email: string;
    private_key: string;
}

export type SearchConsoleErrorCode =
    | 'not_configured'
    | 'invalid_credentials'
    | 'api_disabled'
    | 'no_access'
    | 'request_failed';

export class SearchConsoleError extends Error {
    constructor(public readonly code: SearchConsoleErrorCode, message: string) {
        super(message);
        this.name = 'SearchConsoleError';
    }
}

/** Lee la cuenta de servicio (contenido del archivo JSON de Google) del entorno. */
export function readCredentials(
    env: Record<string, string | undefined> = process.env
): ServiceAccountCredentials {
    const raw = env[SEARCH_CONSOLE.credentialsEnvVar]?.trim();
    if (!raw) throw new SearchConsoleError('not_configured', 'Faltan las credenciales de Search Console');

    let parsed: Partial<ServiceAccountCredentials> | null = null;
    try {
        parsed = JSON.parse(raw);
    } catch {
        // No se incluye el error original: podría contener parte de la clave.
    }
    if (typeof parsed?.client_email !== 'string' || typeof parsed?.private_key !== 'string') {
        throw new SearchConsoleError('invalid_credentials', 'Las credenciales no son un JSON de cuenta de servicio');
    }
    return { client_email: parsed.client_email, private_key: parsed.private_key };
}

/** JWT firmado (RS256) que Google canjea por un token de acceso. */
export function createAssertion(credentials: ServiceAccountCredentials, nowMs: number = Date.now()): string {
    const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
    const issuedAt = Math.floor(nowMs / 1000);
    const unsigned = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({
        iss: credentials.client_email,
        scope: SEARCH_CONSOLE.scope,
        aud: SEARCH_CONSOLE.tokenUrl,
        iat: issuedAt,
        exp: issuedAt + 3600,
    })}`;

    try {
        return `${unsigned}.${createSign('RSA-SHA256').update(unsigned).sign(credentials.private_key, 'base64url')}`;
    } catch {
        throw new SearchConsoleError('invalid_credentials', 'La clave privada de la cuenta de servicio no es válida');
    }
}

async function fetchAccessToken(credentials: ServiceAccountCredentials): Promise<string> {
    const response = await fetch(SEARCH_CONSOLE.tokenUrl, {
        method: 'POST',
        body: new URLSearchParams({
            grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
            assertion: createAssertion(credentials),
        }),
        cache: 'no-store',
        signal: AbortSignal.timeout(SEARCH_CONSOLE.timeoutMs),
    });
    const body = await response.json().catch(() => null);
    if (response.ok && body?.access_token) return body.access_token;

    // 400/401: Google rechazó la cuenta (clave revocada, cuenta eliminada…).
    const rejected = response.status === 400 || response.status === 401;
    throw new SearchConsoleError(
        rejected ? 'invalid_credentials' : 'request_failed',
        `Google no emitió el token (${response.status} ${body?.error ?? ''})`
    );
}

function toApiError(status: number, body: any): SearchConsoleError {
    const error = body?.error;
    const reasons = [
        ...(error?.errors ?? []).map((item: { reason?: string }) => item.reason),
        ...(error?.details ?? []).map((item: { reason?: string }) => item.reason),
    ];
    if (reasons.includes('accessNotConfigured') || reasons.includes('SERVICE_DISABLED')) {
        return new SearchConsoleError('api_disabled', 'La API de Search Console no está habilitada en Google Cloud');
    }
    if (status === 403 && reasons.includes('forbidden')) {
        return new SearchConsoleError('no_access', 'La cuenta de servicio no tiene acceso a la propiedad');
    }
    return new SearchConsoleError('request_failed', `Search Console respondió ${status}: ${error?.message ?? ''}`);
}

export interface SearchAnalyticsQuery {
    startDate: string;
    endDate: string;
    dimensions?: ('query' | 'page' | 'date')[];
    rowLimit?: number;
}

/** Cliente de solo lectura de la API de Search Console. */
export async function createSearchConsoleClient(credentials: ServiceAccountCredentials) {
    const token = await fetchAccessToken(credentials);

    async function request<T>(path: string, body?: object): Promise<T> {
        const response = await fetch(`${SEARCH_CONSOLE.apiBase}${path}`, {
            method: body ? 'POST' : 'GET',
            headers: {
                Authorization: `Bearer ${token}`,
                ...(body ? { 'Content-Type': 'application/json' } : {}),
            },
            body: body ? JSON.stringify(body) : undefined,
            cache: 'no-store',
            signal: AbortSignal.timeout(SEARCH_CONSOLE.timeoutMs),
        });
        const json = await response.json().catch(() => null);
        if (!response.ok) throw toApiError(response.status, json);
        return (json ?? {}) as T;
    }

    const sitePath = (property: string) => `/sites/${encodeURIComponent(property)}`;

    return {
        listSites: async () => (await request<{ siteEntry?: RawSite[] }>('/sites')).siteEntry ?? [],
        listSitemaps: async (property: string) =>
            (await request<{ sitemap?: RawSitemap[] }>(`${sitePath(property)}/sitemaps`)).sitemap ?? [],
        query: async (property: string, query: SearchAnalyticsQuery) =>
            (await request<{ rows?: RawSearchRow[] }>(`${sitePath(property)}/searchAnalytics/query`, query)).rows ?? [],
    };
}
