import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';

const { save } = vi.hoisted(() => ({ save: vi.fn() }));
vi.mock('@/lib/api', () => ({ clearProductCache: vi.fn() }));
vi.mock('@/app/admin/actions', () => ({ deleteProductPermanentlyAction: vi.fn() }));
vi.mock('@/app/admin/product-actions', () => ({ saveProductAction: save }));

import { duplicateProduct, fetchProductForEdit } from '@/components/admin/products/productAdminService';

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
        { id: 'v1', version: 'Player', price: 900, active: true, original_price: 1000, active_original_price: true, product_variant_costs: { cost: 450 } },
        { id: 'v2', version: 'Fan', price: 700, active: false, product_variant_costs: { cost: 0 } },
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
    order_items: [{ variant_id: 'v2' }],
};

/** Cliente mínimo que responde lecturas fijas. */
function fakeSupabase(failOn?: string) {
    const from = (table: string) => {
        const result = failOn === table ? { data: null, error: new Error(`fallo ${table}`) } : { data: table === 'products' ? PRODUCT : READS[table] ?? [], error: null };
        const query: Record<string, unknown> = {};
        for (const m of ['select', 'eq', 'in', 'single']) query[m] = () => query;
        query.then = (ok: (v: unknown) => unknown, ko: (e: unknown) => unknown) => Promise.resolve(result).then(ok, ko);
        return query;
    };
    return { from } as unknown as SupabaseClient;
}

beforeEach(() => {
    vi.clearAllMocks();
    save.mockResolvedValue({ success: true, id: 'nuevo', slug: 'equipo-local-copia', hiddenVariants: 0 });
});

describe('duplicateProduct', () => {
    it('crea una copia inactiva y sin destacar con los mismos datos', async () => {
        expect(await duplicateProduct(fakeSupabase(), 'p1')).toMatchObject({ id: 'nuevo', slug: 'equipo-local-copia' });
        const input = save.mock.calls[0][0];
        expect(input.id).toBeNull();
        expect(input.product).toMatchObject({
            name: 'Local (Copia)',
            slug: 'equipo-local-copia',
            active: false,
            featured: false,
            sort_order: 0,
            team_id: 't1',
            season: 'S1',
            allows_customization: false,
        });
    });

    it('copia versiones, costos, tallas, galería, ligas, parches y jugadores', async () => {
        await duplicateProduct(fakeSupabase(), 'p1');
        const input = save.mock.calls[0][0];
        // Las versiones se cargan ordenadas por precio y entran como nuevas; un costo en cero es «sin costo»
        expect(input.variants).toEqual([
            { id: null, version: 'Fan', price: 700, cost: null, active: false, original_price: 0, active_original_price: false, size_ids: ['s1'] },
            { id: null, version: 'Player', price: 900, cost: 450, active: true, original_price: 1000, active_original_price: true, size_ids: ['s1', 's2'] },
        ]);
        expect(input.images).toEqual(['https://x/2.jpg']);
        expect(input.league_ids).toEqual(['l1', 'l2']);
        expect(input.patch_ids).toEqual(['pa1']);
        expect(input.players).toEqual([{ id: 'j1', sort_order: 10 }]);
    });

    it('avisa si no se pudo guardar en lugar de dar la copia por buena', async () => {
        save.mockResolvedValue({ success: false, error: 'No se pudo guardar.' });
        await expect(duplicateProduct(fakeSupabase(), 'p1')).rejects.toThrow('No se pudo guardar.');
    });
});

describe('fetchProductForEdit', () => {
    it('marca las versiones que ya tienen pedidos', async () => {
        const { variants } = await fetchProductForEdit(fakeSupabase(), 'p1');
        expect(variants.map((v) => [v.version, v.sold])).toEqual([['Fan', true], ['Player', false]]);
    });

    it('no abre el producto si le falta una parte: guardarlo la borraría', async () => {
        for (const table of ['product_patches', 'product_players', 'variant_sizes']) {
            await expect(fetchProductForEdit(fakeSupabase(table), 'p1')).rejects.toThrow(table);
        }
    });
});
