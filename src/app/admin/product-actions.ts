'use server'

import { getAdminUser } from '@/lib/auth/getAdminUser';
import { createAdminClient } from '@/lib/supabase/admin';
import { refreshStore } from '@/lib/cache/refreshStore';
import { generateUniqueSlug } from '@/lib/utils/slug';
import { saveProductSchema, type SaveProductInput } from '@/lib/products/editor/saveProductSchema';
import { productChanges, productDetails, readProductSnapshot } from '@/lib/products/editor/productChanges';
import { tryAdminLog } from '@/lib/audit/writeAdminLog';
import { ADMIN_LOG, type AdminLogAction } from '@/lib/config/adminLog';
import { syncFeaturedOrderAction } from './actions';

const ERRORS: Record<string, string> = {
    PRODUCT_NOT_FOUND: 'Este producto ya no existe o está en la papelera.',
    VARIANT_NOT_FOUND: 'Una versión cambió en otra pantalla. Copiá lo que escribiste y volvé a abrir el producto.',
};
const NOT_SAVED = 'No se pudo guardar. No se cambió nada: volvé a intentar.';

export type SaveProductResult =
    | { success: true; id: string; slug: string; hiddenVariants: number }
    | { success: false; error: string };

/** Crea o actualiza un producto con todas sus partes. Si algo falla, no se guarda ninguna. */
export async function saveProductAction(input: SaveProductInput): Promise<SaveProductResult> {
    const user = await getAdminUser();
    if (!user) return { success: false, error: 'Tu sesión venció. Volvé a entrar en otra pestaña y guardá de nuevo.' };

    const parsed = saveProductSchema.safeParse(input);
    if (!parsed.success) {
        console.error('[save_product] datos no válidos', parsed.error.issues);
        return { success: false, error: 'Hay un dato que no es válido. Revisá precios, tallas y nombre.' };
    }

    const { id, product, variants, league_ids, patch_ids, images, players } = parsed.data;
    const supabase = createAdminClient();
    const slug = await generateUniqueSlug(supabase, product.slug, id);
    if (!slug) return { success: false, error: 'El enlace del producto necesita letras o números.' };

    const before = id ? await readProductSnapshot(supabase, id) : null;
    const { data, error } = await supabase.rpc('save_product', {
        p_id: id,
        p_product: { ...product, slug },
        p_variants: variants,
        p_league_ids: league_ids,
        p_patch_ids: patch_ids,
        p_images: images,
        p_players: players,
    });
    if (error) {
        console.error('[save_product]', error);
        const known = Object.keys(ERRORS).find((code) => error.message.includes(code));
        return { success: false, error: known ? ERRORS[known] : NOT_SAVED };
    }

    const saved = data as { id: string; hidden_variants: number };

    // Ya quedó guardado: de aquí en adelante un fallo no lo deshace
    try {
        if (id || product.featured) {
            // También avisa a la tienda
            await syncFeaturedOrderAction({ targetProductId: saved.id, targetOrder: product.sort_order, isFeatured: product.featured });
        } else {
            await refreshStore();
        }
    } catch (syncError) {
        console.error('[save_product] orden de destacados', syncError);
    }

    const after = await readProductSnapshot(supabase, saved.id);
    if (after) {
        const newPhoto = before && before.image !== after.image ? { before: before.image, after: after.image } : {};
        await tryAdminLog(user, id ? ADMIN_LOG.productUpdated : ADMIN_LOG.productCreated, {
            ...productDetails(saved.id, after),
            ...newPhoto,
            changes: before ? productChanges(before, after) : [],
        });
    }

    return { success: true, id: saved.id, slug, hiddenVariants: saved.hidden_variants };
}

type ProductStateResult = { success: true } | { success: false; error: string };

/** Cambia un producto sin abrirlo y deja constancia de quién lo hizo. */
async function changeProductState(id: string, change: Record<string, unknown>, action: AdminLogAction): Promise<ProductStateResult> {
    const user = await getAdminUser();
    if (!user) return { success: false, error: 'Tu sesión venció. Volvé a entrar.' };

    const supabase = createAdminClient();
    const { data, error } = await supabase.from('products').update(change).eq('id', id).select('id');
    if (error) {
        console.error('[productos]', action, error);
        return { success: false, error: NOT_SAVED };
    }
    if (!data?.length) return { success: false, error: 'Este producto ya no existe.' };

    const product = await readProductSnapshot(supabase, id);
    if (product) await tryAdminLog(user, action, productDetails(id, product));
    return { success: true };
}

export async function setProductVisibleAction(id: string, visible: boolean): Promise<ProductStateResult> {
    const result = await changeProductState(id, { active: visible }, visible ? ADMIN_LOG.productShown : ADMIN_LOG.productHidden);
    if (result.success) await refreshStore();
    return result;
}

export async function trashProductAction(id: string): Promise<ProductStateResult> {
    const result = await changeProductState(id, { deleted_at: new Date().toISOString() }, ADMIN_LOG.productTrashed);
    // Libera su lugar entre los destacados y avisa a la tienda
    if (result.success) await syncFeaturedOrderAction({ targetProductId: id, isFeatured: false });
    return result;
}

/** Vuelve oculto, para revisarlo antes de mostrarlo. */
export async function restoreProductAction(id: string): Promise<ProductStateResult> {
    return changeProductState(id, { deleted_at: null, active: false }, ADMIN_LOG.productRestored);
}
