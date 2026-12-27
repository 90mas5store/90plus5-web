// @vitest-environment node
import { createVerify, generateKeyPairSync } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }));

import { SEARCH_CONSOLE } from '@/lib/config/searchConsole';
import { SITE_CONFIG } from '@/lib/config/site';
import { createAssertion, readCredentials } from '@/lib/search-console/client.server';
import { getSearchConsoleResponse } from '@/lib/search-console/report.server';
import {
    buildTrend,
    findOpportunities,
    getSearchConsoleWindow,
    normalizeSearchConsoleRange,
    pickProperty,
    toSitemaps,
} from '@/lib/search-console/transform';

const { privateKey, publicKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    publicKeyEncoding: { type: 'spki', format: 'pem' },
});
const credentials = { client_email: 'bot@example.iam.gserviceaccount.com', private_key: privateKey };
const domainProperty = `sc-domain:${SITE_CONFIG.domain}`;

describe('transformaciones de Search Console', () => {
    it('usa hora del Pacífico y un período anterior contiguo de igual duración', () => {
        // 05:00 UTC del 20 todavía es 19 en California.
        const window = getSearchConsoleWindow('7d', new Date('2030-01-20T05:00:00Z'));
        expect(window).toEqual({
            startDate: '2030-01-10',
            endDate: '2030-01-16',
            previous: { startDate: '2030-01-03', endDate: '2030-01-09' },
        });
        expect(getSearchConsoleWindow('all').previous).toBeNull();
    });

    it('normaliza rangos desconocidos', () => {
        expect(normalizeSearchConsoleRange('30d')).toBe('30d');
        expect(normalizeSearchConsoleRange('today')).toBe('7d');
        expect(normalizeSearchConsoleRange('toString')).toBe('7d');
    });

    it('elige la propiedad del dominio e ignora ajenas o sin verificar', () => {
        const prefix = { siteUrl: `https://${SITE_CONFIG.domain}/`, permissionLevel: 'siteFullUser' };
        const other = { siteUrl: 'https://otra.example/', permissionLevel: 'siteOwner' };
        expect(pickProperty([other, prefix], SITE_CONFIG.domain)).toBe(prefix.siteUrl);
        expect(
            pickProperty([prefix, { siteUrl: domainProperty, permissionLevel: 'siteFullUser' }], SITE_CONFIG.domain)
        ).toBe(domainProperty);
        expect(
            pickProperty([other, { siteUrl: domainProperty, permissionLevel: 'siteUnverifiedUser' }], SITE_CONFIG.domain)
        ).toBeNull();
    });

    it('rellena días vacíos y agrupa por mes los períodos largos', () => {
        const rows = [{ keys: ['2030-01-02'], clicks: 3, impressions: 40 }];
        expect(buildTrend(rows, '2030-01-01', '2030-01-03').map((p) => p.clicks)).toEqual([0, 3, 0]);
        expect(buildTrend(rows, '2029-10-01', '2030-02-10')).toEqual([
            { period: '2030-01', clicks: 3, impressions: 40 },
            { period: '2030-02', clicks: 0, impressions: 0 },
        ]);
        expect(buildTrend([], '2030-01-01', '2030-01-03')).toEqual([]);
    });

    it('detecta oportunidades por posición e impresiones', () => {
        const row = (key: string, position: number, impressions: number) => ({ key, position, impressions, clicks: 0, ctr: 0 });
        const result = findOpportunities([row('top', 2, 900), row('b', 8, 50), row('a', 12, 90), row('poca', 9, 1), row('lejos', 45, 500)]);
        expect(result.map((r) => r.key)).toEqual(['a', 'b']);
    });

    it('convierte los contadores de texto de los sitemaps', () => {
        const [sitemap] = toSitemaps([{ path: 'x', errors: '2', contents: [{ submitted: '10' }, { submitted: '5' }] }]);
        expect(sitemap).toMatchObject({ errors: 2, warnings: 0, submittedUrls: 15, lastDownloaded: null });
    });
});

describe('credenciales', () => {
    it('distingue ausencia de formato inválido', () => {
        expect(() => readCredentials({})).toThrow(expect.objectContaining({ code: 'not_configured' }));
        for (const raw of ['no-json', 'null', '{"client_email":"x"}']) {
            expect(() => readCredentials({ [SEARCH_CONSOLE.credentialsEnvVar]: raw })).toThrow(
                expect.objectContaining({ code: 'invalid_credentials' })
            );
        }
    });

    it('firma un JWT verificable de solo lectura', () => {
        const [header, claims, signature] = createAssertion(credentials, 1_000_000).split('.');
        expect(createVerify('RSA-SHA256').update(`${header}.${claims}`).verify(publicKey, signature, 'base64url')).toBe(true);
        expect(JSON.parse(Buffer.from(claims, 'base64url').toString())).toEqual({
            iss: credentials.client_email,
            scope: SEARCH_CONSOLE.scope,
            aud: SEARCH_CONSOLE.tokenUrl,
            iat: 1000,
            exp: 4600,
        });
    });
});

describe('getSearchConsoleResponse', () => {
    const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
    let handler: (url: string, init: RequestInit) => Response;

    beforeEach(() => {
        vi.stubEnv(SEARCH_CONSOLE.credentialsEnvVar, JSON.stringify(credentials));
        vi.stubGlobal('fetch', async (url: string, init: RequestInit) =>
            url === SEARCH_CONSOLE.tokenUrl ? json({ access_token: 'token' }) : handler(url, init)
        );
    });
    afterEach(() => {
        vi.unstubAllEnvs();
        vi.unstubAllGlobals();
    });

    it('arma el reporte aunque falle el sitemap', async () => {
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        handler = (url, init) => {
            if (url.endsWith('/sites')) return json({ siteEntry: [{ siteUrl: domainProperty, permissionLevel: 'siteFullUser' }] });
            if (url.endsWith('/sitemaps')) return json({}, 500);
            expect(url).toContain(encodeURIComponent(domainProperty));
            const { dimensions } = JSON.parse(String(init.body));
            return json({ rows: [{ keys: dimensions && ['camisetas'], clicks: 5, impressions: 100, ctr: 0.05, position: 7.26 }] });
        };
        const response = await getSearchConsoleResponse('7d');
        expect(response).toMatchObject({
            status: 'ready',
            report: {
                property: domainProperty,
                totals: { clicks: 5, impressions: 100, ctr: 5, position: 7.3 },
                opportunities: [{ key: 'camisetas' }],
                sitemaps: null,
            },
        });
    });

    it('indica qué correo necesita acceso', async () => {
        handler = () => json({});
        expect(await getSearchConsoleResponse('7d')).toEqual({
            status: 'no_access',
            serviceAccountEmail: credentials.client_email,
        });
    });

    it('reconoce la API deshabilitada y propaga fallos de Google', async () => {
        handler = () => json({ error: { errors: [{ reason: 'accessNotConfigured' }] } }, 403);
        expect(await getSearchConsoleResponse('7d')).toEqual({ status: 'api_disabled' });
        handler = () => json({}, 500);
        await expect(getSearchConsoleResponse('7d')).rejects.toMatchObject({ code: 'request_failed' });
    });

    it('sin credenciales no llama a Google', async () => {
        vi.stubEnv(SEARCH_CONSOLE.credentialsEnvVar, '');
        handler = () => { throw new Error('no debería llamar'); };
        expect(await getSearchConsoleResponse('7d')).toEqual({ status: 'not_configured' });
    });
});
