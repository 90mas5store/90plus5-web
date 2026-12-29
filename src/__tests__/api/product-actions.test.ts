import { beforeEach, describe, expect, it, vi } from 'vitest';

const getAdminUser = vi.fn();
const rpc = vi.fn();
const refreshStore = vi.fn();
const syncFeatured = vi.fn();
const uniqueSlug = vi.fn();
const log = vi.fn();
const snapshot = vi.fn();
const changed = vi.fn();

vi.mock('@/lib/auth/getAdminUser', () => ({ getAdminUser: () => getAdminUser() }));
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({ rpc, from }) }));
vi.mock('@/lib/audit/writeAdminLog', () => ({ tryAdminLog: (...a: unknown[]) => log(...a) }));
vi.mock('@/lib/cache/refreshStore', () => ({ refreshStore: () => refreshStore() }));
vi.mock('@/app/admin/actions', () => ({ syncFeaturedOrderAction: (a: unknown) => syncFeatured(a) }));
vi.mock('@/lib/utils/slug', async (original) => ({ ...(await original<object>()), generateUniqueSlug: (...a: unknown[]) => uniqueSlug(...a) }));

/** Lectura del producto y cambios sueltos (mostrar, ocultar, papelera). */
const from = () => ({
    select: () => ({ eq: () => ({ maybeSingle: () => snapshot() }) }),
    update: (values: object) => ({ eq: (_: string, id: string) => ({ select: () => changed(values, id) }) }),
});
const row = (price: number) => ({ data: { name: 'Local', active: true, teams: { name: 'Equipo' }, product_variants: [{ id: 'v', version: 'Fan', price }] }, error: null as unknown });

import { saveProductAction, setProductVisibleAction, trashProductAction } from '@/app/admin/product-actions';
import { buildSaveInput, EMPTY_DRAFT, EMPTY_FORM } from '@/lib/products/editor/productDraft';

const ID = '11111111-1111-4111-8111-111111111111';
const CATEGORY = '22222222-2222-4222-8222-222222222222';
const SIZE = '33333333-3333-4333-8333-333333333333';

const input = (id?: string, form = {}, variant = {}) =>
    buildSaveInput(
        {
            ...EMPTY_DRAFT,
            formData: { ...EMPTY_FORM, name: 'Local', slug: 'local', category_id: CATEGORY, ...form },
            variants: [
                { tempId: 'a', version: 'Fan', price: 899, cost: 600, active: true, original_price: 0, active_original_price: false, sizeIds: new Set([SIZE]), ...variant },
            ],
        },
        [],
        id
    );

beforeEach(() => {
    vi.clearAllMocks();
    getAdminUser.mockResolvedValue({ id: 'admin-1', email: 'admin@example.com' });
    uniqueSlug.mockImplementation(async (_client: unknown, slug: string) => slug);
    rpc.mockResolvedValue({ data: { id: ID, hidden_variants: 0 }, error: null });
    snapshot.mockResolvedValue(row(899));
    changed.mockResolvedValue({ data: [{ id: ID }], error: null });
    syncFeatured.mockResolvedValue({ success: true });
});

describe('saveProductAction', () => {
    it('no guarda nada sin sesión de administrador', async () => {
        getAdminUser.mockResolvedValue(null);
        expect(await saveProductAction(input())).toMatchObject({ success: false });
        expect(rpc).not.toHaveBeenCalled();
    });

    it('rechaza versiones y precios que la base no admite', async () => {
        for (const bad of [{ version: 'Retro' }, { price: -1 }, { price: NaN }, { original_price: 99999 }, { sizeIds: new Set(['x']) }]) {
            expect((await saveProductAction(input(undefined, {}, bad))).success).toBe(false);
        }
        expect(rpc).not.toHaveBeenCalled();
    });

    it('manda todo en una sola llamada y avisa a la tienda', async () => {
        expect(await saveProductAction(input())).toEqual({ success: true, id: ID, slug: 'local', hiddenVariants: 0 });
        expect(rpc).toHaveBeenCalledTimes(1);
        expect(rpc).toHaveBeenCalledWith('save_product', {
            p_id: null,
            p_product: expect.objectContaining({ name: 'Local', team_id: null, category_id: CATEGORY, model_group: null }),
            p_variants: [expect.objectContaining({ id: null, version: 'Fan', price: 899, cost: 600, size_ids: [SIZE] })],
            p_league_ids: [],
            p_patch_ids: [],
            p_images: [],
            p_players: [],
        });
        expect(refreshStore).toHaveBeenCalled();
        expect(syncFeatured).not.toHaveBeenCalled();
    });

    it('acomoda los destacados al editar', async () => {
        await saveProductAction(input(ID, { featured: true, sort_order: 2 }));
        expect(uniqueSlug).toHaveBeenCalledWith(expect.anything(), 'local', ID);
        expect(syncFeatured).toHaveBeenCalledWith({ targetProductId: ID, targetOrder: 2, isFeatured: true });
    });

    it('si la base falla dice que no se cambió nada', async () => {
        rpc.mockResolvedValue({ data: null, error: { message: 'otro error' } });
        expect(await saveProductAction(input(ID))).toEqual({ success: false, error: expect.stringContaining('No se cambió nada') });
        rpc.mockResolvedValue({ data: null, error: { message: 'PRODUCT_NOT_FOUND' } });
        expect(await saveProductAction(input(ID))).toEqual({ success: false, error: expect.stringContaining('papelera') });
        expect(refreshStore).not.toHaveBeenCalled();
    });

    it('deja en el registro quién cambió el precio y cuánto valía antes', async () => {
        snapshot.mockResolvedValueOnce(row(899)).mockResolvedValueOnce(row(950));
        await saveProductAction(input(ID));
        expect(log).toHaveBeenCalledWith(expect.objectContaining({ id: 'admin-1' }), 'UPDATE_PRODUCT', expect.objectContaining({
            product_id: ID, product: 'Local', owner: 'Equipo', changes: [{ label: 'Precio', before: 'L 899', after: 'L 950' }],
        }));
    });

    it('si el producto no se puede leer para el registro, igual se guarda', async () => {
        snapshot.mockRejectedValue(new Error('x'));
        expect(await saveProductAction(input(ID))).toMatchObject({ success: true });
        expect(log).not.toHaveBeenCalled();
    });

    it('un fallo al acomodar destacados no da por perdido lo que ya se guardó', async () => {
        syncFeatured.mockRejectedValue(new Error('x'));
        expect(await saveProductAction(input(ID))).toMatchObject({ success: true });
    });
});

describe('mostrar, ocultar y papelera', () => {
    it('piden sesión y no registran lo que no pasó', async () => {
        getAdminUser.mockResolvedValue(null);
        expect(await setProductVisibleAction(ID, false)).toMatchObject({ success: false });
        expect(changed).not.toHaveBeenCalled();

        getAdminUser.mockResolvedValue({ id: 'admin-1' });
        changed.mockResolvedValue({ data: [], error: null });
        expect(await trashProductAction(ID)).toMatchObject({ success: false });
        expect(log).not.toHaveBeenCalled();
        expect(syncFeatured).not.toHaveBeenCalled();
    });

    it('cambian solo eso, avisan a la tienda y quedan registrados', async () => {
        expect(await setProductVisibleAction(ID, false)).toEqual({ success: true });
        expect(changed).toHaveBeenCalledWith({ active: false }, ID);
        expect(refreshStore).toHaveBeenCalled();
        expect(log).toHaveBeenCalledWith(expect.anything(), 'HIDE_PRODUCT', expect.objectContaining({ product_id: ID }));

        await trashProductAction(ID);
        expect(syncFeatured).toHaveBeenCalledWith({ targetProductId: ID, isFeatured: false });
    });
});
