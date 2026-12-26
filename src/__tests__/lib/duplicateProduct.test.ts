import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';

const { syncFeatured } = vi.hoisted(() => ({ syncFeatured: vi.fn() }));
vi.mock('@/lib/api', () => ({ clearProductCache: vi.fn() }));
vi.mock('@/app/admin/actions', () => ({
    revalidateProduct: vi.fn(),
    syncFeaturedOrderAction: syncFeatured,
    deleteProductPermanentlyAction: vi.fn(),
}));

import { duplicateProduct } from '@/components/admin/products/productAdminService';

type Row = Record<string, unknown>;

const PRODUCT: Row = {
    name: 'Local',
    slug: 'equipo-local',
    description: 'Texto',
    image_url: 'https://x/1.jpg',
    team_id: 't1',
    league_id: 'l1',
    category_id: 'c1',
    brand_id: 'b1',
    gender: 'man',
    season: 'S1',
    active: true,
    featured: true,
    sort_order: 3,
    allows_customization: false,
    product_variants: [
        { id: 'v1', version: 'Jugador', price: 900, active: true, original_price: 1000, active_original_price: true, product_variant_costs: { cost: 450 } },
        { id: 'v2', version: 'Aficionado', price: 700, active: false, product_variant_costs: { cost: 300 } },
    ],
    product_leagues: [{ league_id: 'l1' }, { league_id: 'l2' }],
    product_images: [{ id: 'i1', image_url: 'https://x/2.jpg', sort_order: 0 }],
};

const READS: Record<string, Row[]> = {
    product_patches: [{ patch_id: 'pa1' }],
    product_players: [{ player_id: 'j1', sort_order: 10 }],
    variant_sizes: [
        { variant_id: 'v1', size_id: 's1' },
        { variant_id: 'v1', size_id: 's2' },
        { variant_id: 'v2', size_id: 's1' },
    ],
};

/** Cliente mínimo: responde lecturas fijas y registra lo que se escribe por tabla. */
function fakeSupabase(failOn?: string) {
    const writes: Record<string, Row[]> = {};
    const from = (table: string) => {
        let result: { data: unknown; error: unknown; count?: number } = {
            data: table === 'products' ? PRODUCT : READS[table] ?? [],
            error: null,
            count: 0,
        };
        const write = (payload: Row | Row[]) => {
            const rows = Array.isArray(payload) ? payload : [payload];
            (writes[table] ??= []).push(...rows);
            result = failOn === table
                ? { data: null, error: new Error(`fallo ${table}`) }
                : { data: { id: `${table}-${writes[table].length}` }, error: null };
            return query;
        };
        const query: Record<string, unknown> = { insert: write, upsert: write };
        for (const m of ['select', 'eq', 'neq', 'is', 'in', 'single']) query[m] = () => query;
        query.then = (ok: (v: unknown) => unknown, ko: (e: unknown) => unknown) => Promise.resolve(result).then(ok, ko);
        return query;
    };
    return { client: { from } as unknown as SupabaseClient, writes };
}

describe('duplicateProduct', () => {
    beforeEach(() => vi.clearAllMocks());

    it('crea una copia inactiva y sin destacar con los mismos datos', async () => {
        const { client, writes } = fakeSupabase();
        const res = await duplicateProduct(client, 'p1');

        expect(res).toEqual({ id: 'products-1', slug: 'equipo-local-copia' });
        expect(writes.products).toEqual([
            expect.objectContaining({
                name: 'Local (Copia)',
                active: false,
                featured: false,
                sort_order: 0,
                team_id: 't1',
                season: 'S1',
                allows_customization: false,
            }),
        ]);
        expect(syncFeatured).not.toHaveBeenCalled();
    });

    it('copia versiones, costos, tallas, galería, ligas, parches y jugadores', async () => {
        const { client, writes } = fakeSupabase();
        await duplicateProduct(client, 'p1');

        // Las versiones se cargan ordenadas por precio
        expect(writes.product_variants).toEqual([
            expect.objectContaining({ product_id: 'products-1', version: 'Aficionado', price: 700, active: false }),
            expect.objectContaining({ version: 'Jugador', price: 900, original_price: 1000, active_original_price: true }),
        ]);
        expect(writes.product_variant_costs).toEqual([
            { variant_id: 'product_variants-1', cost: 300 },
            { variant_id: 'product_variants-2', cost: 450 },
        ]);
        expect(writes.variant_sizes.map((s) => [s.variant_id, s.size_id])).toEqual([
            ['product_variants-1', 's1'],
            ['product_variants-2', 's1'],
            ['product_variants-2', 's2'],
        ]);
        expect(writes.product_images).toEqual([{ product_id: 'products-1', image_url: 'https://x/2.jpg', sort_order: 0 }]);
        expect(writes.product_leagues.map((l) => l.league_id)).toEqual(['l1', 'l2']);
        expect(writes.product_patches).toEqual([{ product_id: 'products-1', patch_id: 'pa1' }]);
        expect(writes.product_players).toEqual([{ product_id: 'products-1', player_id: 'j1', sort_order: 10 }]);
    });

    it('avisa si falla una parte en lugar de dar la copia por buena', async () => {
        const { client } = fakeSupabase('product_variants');
        await expect(duplicateProduct(client, 'p1')).rejects.toThrow('fallo product_variants');
    });
});
