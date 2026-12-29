import { beforeEach, describe, expect, it, vi } from 'vitest';

const ID = '11111111-1111-4111-8111-111111111111';
const STORE = 'https://tienda.supabase.co';
const photo = (name: string) => `${STORE}/storage/v1/object/public/products/${name}.webp`;

interface Log { action: string; details: Record<string, string> }
const state = vi.hoisted(() => ({ image: '', logs: [] as { action: string; details: Record<string, string> }[], logFails: false }));

/** Base mínima: un producto y el registro de cambios. */
function fakeDb() {
    const query = (table: string) => {
        const filters: Record<string, unknown> = {};
        let update: { image_url: string } | null = null;
        const chain = {
            select: () => chain,
            order: () => chain,
            limit: () => chain,
            eq: (column: string, value: unknown) => { filters[column] = value; return chain; },
            update: (values: { image_url: string }) => { update = values; return chain; },
            insert: async (log: Log) => {
                if (state.logFails) return { error: { message: 'fallo' } };
                state.logs.unshift(log);
                return { error: null };
            },
            maybeSingle: async () => {
                if (table === 'products') {
                    if (filters.id !== ID || filters.image_url !== state.image) return { data: null, error: null };
                    state.image = update!.image_url;
                    return { data: { id: ID, name: 'Local' }, error: null };
                }
                const found = state.logs.find((log) =>
                    log.action === filters.action && log.details.product_id === filters['details->>product_id'] && log.details.after === filters['details->>after']);
                return { data: found ?? null, error: null };
            },
        };
        return chain;
    };
    return { from: query };
}

vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => fakeDb() }));
vi.mock('@/lib/auth/requireAdminApi', () => ({ requireAdminApi: async () => null }));
vi.mock('@/lib/auth/getAdminUser', () => ({ getAdminUser: async () => ({ email: 'admin@example.com' }) }));
vi.mock('@/lib/catalog/ranking.server', () => ({ getCatalogRanking: async () => [] }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

import { DELETE, PATCH } from '@/app/api/admin/catalog/photos/route';

const send = (run: (request: Request) => Promise<Response>, body: unknown) =>
    run(new Request('http://localhost/x', { method: 'POST', body: JSON.stringify(body) }));

describe('cambio de fotos existentes', () => {
    beforeEach(() => {
        vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', STORE);
        vi.spyOn(console, 'error').mockImplementation(() => {});
        Object.assign(state, { image: photo('vieja'), logs: [], logFails: false });
    });

    it('cambia la foto y después puede volver a la anterior', async () => {
        expect((await send(PATCH, { id: ID, current: photo('vieja'), next: photo('nueva') })).status).toBe(200);
        expect(state.image).toBe(photo('nueva'));

        const undo = await send(DELETE, { id: ID, current: photo('nueva') });
        expect(await undo.json()).toEqual({ image: photo('vieja') });
        expect(state.image).toBe(photo('vieja'));
    });

    it('no pisa una foto que otra persona cambió mientras tanto', async () => {
        state.image = photo('otra');
        expect((await send(PATCH, { id: ID, current: photo('vieja'), next: photo('nueva') })).status).toBe(409);
        expect(state.image).toBe(photo('otra'));
        expect(state.logs).toEqual([]);
    });

    it('si no se puede registrar el cambio, la foto anterior sigue en la tienda', async () => {
        state.logFails = true;
        expect((await send(PATCH, { id: ID, current: photo('vieja'), next: photo('nueva') })).status).toBe(500);
        expect(state.image).toBe(photo('vieja'));
    });

    it('rechaza fotos de fuera de la tienda y deshacer sin una foto anterior', async () => {
        const next = 'https://otro.example/storage/v1/object/public/products/x.webp';
        expect((await send(PATCH, { id: ID, current: photo('vieja'), next })).status).toBe(400);
        expect((await send(DELETE, { id: ID, current: photo('vieja') })).status).toBe(404);
        expect(state.image).toBe(photo('vieja'));
    });
});
