import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const revalidatePath = vi.fn();
vi.mock('next/cache', () => ({ revalidatePath: (...args: unknown[]) => revalidatePath(...args) }));
vi.mock('@/lib/api', () => ({ clearProductCache: vi.fn() }));
vi.mock('@/lib/search/searchSettings', () => ({ invalidateSearchSettingsCache: vi.fn() }));

import { POST } from '@/app/api/revalidate/route';
import { createRefreshSignature } from '@/lib/cache/refreshSignature';
import { REFRESH_HEADER } from '@/lib/cache/refreshStore';

const call = (headers: Record<string, string> = {}) =>
    POST(new NextRequest('https://tienda.test/api/revalidate', { method: 'POST', headers }));

describe('/api/revalidate', () => {
    beforeEach(() => {
        vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'clave-de-prueba');
        vi.stubEnv('REVALIDATE_SECRET', '');
        revalidatePath.mockClear();
    });
    afterEach(() => vi.unstubAllEnvs());

    it('actualiza toda la tienda con la firma de otra copia del admin', async () => {
        const response = await call({ [REFRESH_HEADER]: createRefreshSignature()! });
        expect(response.status).toBe(200);
        expect(revalidatePath).toHaveBeenCalledWith('/', 'layout');
    });

    it('rechaza sin firma, con firma ajena o con un secreto vacío', async () => {
        for (const headers of [{}, { [REFRESH_HEADER]: 'otra' }, { 'x-webhook-secret': '' }] as Record<string, string>[]) {
            expect((await call(headers)).status).toBe(401);
        }
        expect(revalidatePath).not.toHaveBeenCalled();
    });
});
