import { SupabaseClient } from '@supabase/supabase-js';
import { clearProductCache } from '@/lib/api';
import {
    revalidateProduct,
    syncFeaturedOrderAction,
    deleteProductPermanentlyAction,
} from '@/app/admin/actions';
import { generateUniqueSlug } from '@/lib/utils/slug';
import {
    getVariantCost,
    saveVariantCost,
    VARIANT_COST_SELECT,
    type WithVariantCost,
} from '@/lib/catalog/variantCost';
import {
    AdminVariant,
    AdminPlayer,
    AdminProductFormData,
    CatalogItem,
    AdminSize,
    AdminPatch,
} from '@/types/adminProduct';
import { GalleryImage } from '@/components/admin/ProductGalleryManager';

export interface ProductCatalogData {
    teams: CatalogItem[];
    leagues: CatalogItem[];
    categories: CatalogItem[];
    brands: CatalogItem[];
    allSizes: AdminSize[];
    allPatches: AdminPatch[];
    availableVersions: string[];
    featuredProducts: any[];
    existingModelGroups: string[];
    existingColors: { name: string; hex: string }[];
}

export interface LoadedProductData {
    formData: AdminProductFormData;
    variants: AdminVariant[];
    productImages: GalleryImage[];
    productPatches: Set<string>;
    selectedLeagues: Set<string>;
    selectedPlayerIds: Set<string>;
}

import { getTeamBrandsMap } from '@/lib/teamBrandSettings';

export interface CreateProductParams {
    formData: AdminProductFormData;
    productPatches: Set<string>;
    selectedLeagues: Set<string>;
    productImages: GalleryImage[];
    selectedPlayerIds: Set<string>;
    teamPlayers: AdminPlayer[];
    variants: AdminVariant[];
}

export interface SaveProductParams extends CreateProductParams {
    id: string;
}

/**
 * Consulta la sugerencia de marca para un equipo basada en su último producto
 */
export async function fetchTeamBrandSuggestion(
    supabase: SupabaseClient,
    teamId: string
): Promise<string | null> {
    if (!teamId) return null;
    try {
        // 1. Consultar configuración directa asignada en el CRM de Equipos
        const brandMap = await getTeamBrandsMap(supabase);
        if (brandMap && brandMap[teamId]) {
            return brandMap[teamId];
        }

        // 2. Fallback: consultar el último producto creado para ese equipo
        const { data, error } = await supabase
            .from('products')
            .select('brand_id')
            .eq('team_id', teamId)
            .not('brand_id', 'is', null)
            .order('created_at', { ascending: false })
            .limit(1);

        if (error || !data || data.length === 0) return null;
        return data[0].brand_id || null;
    } catch {
        return null;
    }
}

/**
 * Carga todos los catálogos auxiliares necesarios para la edición de productos
 */
export async function fetchProductCatalogs(supabase: SupabaseClient): Promise<ProductCatalogData> {
    const [teamsRes, leaguesRes, catsRes, sizesRes, patchesRes, brandsRes, variantsRes, featuredRes, groupsRes] =
        await Promise.all([
            supabase.from('teams').select('id, name, league_id, country').order('name'),
            supabase.from('leagues').select('id, name').order('name'),
            supabase.from('categories').select('id, name, slug').order('name'),
            supabase
                .from('sizes')
                .select('id, label, sort_order, category_id, gender, additional_cost, active')
                .eq('active', true)
                .order('sort_order'),
            supabase.from('patches').select('id, name, category_id, competition_id').eq('active', true).order('name'),
            supabase.from('brands').select('id, name').eq('active', true).is('deleted_at', null).order('name'),
            supabase.from('product_variants').select('version'),
            supabase
                .from('products')
                .select('id, name, sort_order, teams(name)')
                .eq('featured', true)
                .is('deleted_at', null)
                .order('sort_order', { ascending: true }),
            supabase
                .from('products')
                .select('model_group, color_name, color_hex')
                .is('deleted_at', null)
                .then((res) => res, () => ({ data: null })),
        ]);

    let availableVersions = ['Fan', 'Player', 'Estandar'];
    if (variantsRes.data) {
        const dbVersions = Array.from(
            new Set<string>((variantsRes.data as { version: string }[]).map((v) => String(v.version)))
        );
        availableVersions = Array.from(new Set(['Fan', 'Player', 'Estandar', ...dbVersions])).sort();
    }

    const groupRows =
        (groupsRes?.data as
            | {
                  model_group?: string | null;
                  color_name?: string | null;
                  color_hex?: string | null;
              }[]
            | null) || [];

    const existingModelGroups = Array.from(
        new Set<string>(
            groupRows.map((r) => (r.model_group || '').trim()).filter(Boolean)
        )
    ).sort();

    const colorMap = new Map<string, { name: string; hex: string }>();
    for (const row of groupRows) {
        const name = (row.color_name || '').trim();
        const hex = (row.color_hex || '').trim();
        if (!name || !/^#[0-9a-fA-F]{6}$/.test(hex)) continue;
        const key = name.toLowerCase();
        if (!colorMap.has(key)) {
            colorMap.set(key, { name, hex: hex.toUpperCase() });
        }
    }
    const existingColors = Array.from(colorMap.values()).sort((a, b) =>
        a.name.localeCompare(b.name)
    );

    return {
        teams: teamsRes.data || [],
        leagues: leaguesRes.data || [],
        categories: catsRes.data || [],
        brands: brandsRes.data || [],
        allSizes: sizesRes.data || [],
        allPatches: patchesRes.data || [],
        availableVersions,
        featuredProducts: featuredRes.data || [],
        existingModelGroups,
        existingColors,
    };
}

/**
 * Carga los datos de un producto específico para edición
 */
export async function fetchProductForEdit(supabase: SupabaseClient, id: string): Promise<LoadedProductData> {
    const { data: product, error } = await supabase
        .from('products')
        .select(`
            *,
            product_variants(*, ${VARIANT_COST_SELECT}),
            product_leagues(league_id),
            product_images(id, image_url, sort_order)
        `)
        .eq('id', id)
        .single();

    if (error) throw error;

    // Cargar Parches
    const { data: pPatches } = await supabase
        .from('product_patches')
        .select('patch_id')
        .eq('product_id', id);

    const productPatches = new Set(pPatches?.map((p) => p.patch_id) || []);

    // Cargar Jugadores de este Producto (product_players)
    const { data: pPlayers } = await supabase
        .from('product_players')
        .select('player_id')
        .eq('product_id', id);

    const selectedPlayerIds = new Set(pPlayers?.map((p) => p.player_id) || []);

    // Cargar Variant Sizes
    const variantIds = product.product_variants?.map((v: { id: string }) => v.id) || [];
    const variantSizesMap: Record<string, string[]> = {};

    if (variantIds.length > 0) {
        const { data: vSizes } = await supabase
            .from('variant_sizes')
            .select('variant_id, size_id')
            .in('variant_id', variantIds)
            .eq('active', true);

        vSizes?.forEach((vs: { variant_id: string; size_id: string }) => {
            if (!variantSizesMap[vs.variant_id]) variantSizesMap[vs.variant_id] = [];
            variantSizesMap[vs.variant_id].push(vs.size_id);
        });
    }

    // Cargar Ligas
    const selectedLeagues = new Set<string>();
    if (product.product_leagues && product.product_leagues.length > 0) {
        product.product_leagues.forEach((pl: { league_id: string }) => selectedLeagues.add(pl.league_id));
    } else if (product.league_id) {
        selectedLeagues.add(product.league_id);
    }

    // Mapear Form Data
    const formData: AdminProductFormData = {
        name: product.name || '',
        description: product.description || '',
        slug: product.slug || '',
        image_url: product.image_url || '',
        team_id: product.team_id || '',
        league_id: product.league_id || '',
        category_id: product.category_id || '',
        brand_id: product.brand_id || '',
        gender: product.gender || '',
        active: product.active ?? true,
        featured: product.featured ?? false,
        allows_customization: product.allows_customization ?? true,
        sort_order: product.sort_order || 0,
        season: product.season || '',
        model_group: product.model_group || '',
        color_name: product.color_name || '',
        color_hex: product.color_hex || '',
    };

    // Mapear Variantes
    const loadedVariants: AdminVariant[] = (product.product_variants || []).map(
        (v: {
            id: string;
            version: string;
            price: number;
            active: boolean;
            original_price?: number;
            active_original_price?: boolean;
        } & WithVariantCost) => ({
            id: v.id,
            tempId: v.id,
            version: v.version,
            price: v.price,
            cost: getVariantCost(v) ?? 0,
            active: v.active,
            original_price: v.original_price || 0,
            active_original_price: v.active_original_price || false,
            sizeIds: new Set(variantSizesMap[v.id] || []),
        })
    );
    loadedVariants.sort((a, b) => a.price - b.price);

    // Cargar Galería de Imágenes
    const productImages: GalleryImage[] = (product.product_images || [])
        .sort((a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order)
        .map((img: { id: string; image_url: string; sort_order: number }) => ({
            tempId: img.id,
            id: img.id,
            image_url: img.image_url,
            sort_order: img.sort_order,
        }));

    return {
        formData,
        variants: loadedVariants,
        productImages,
        productPatches,
        selectedLeagues,
        selectedPlayerIds,
    };
}

/**
 * Guarda las modificaciones completas del producto en base de datos
 */
export async function saveProductChanges(
    supabase: SupabaseClient,
    params: SaveProductParams
): Promise<string> {
    const {
        id,
        formData,
        productPatches,
        selectedLeagues,
        productImages,
        selectedPlayerIds,
        teamPlayers,
        variants,
    } = params;

    const rawSlug = formData.slug || formData.name;
    const cleanSlug = await generateUniqueSlug(supabase, rawSlug, id);
    const allLeagueIds = new Set<string>(selectedLeagues);
    if (formData.league_id) allLeagueIds.add(formData.league_id);
    const primaryLeagueId =
        formData.league_id || (allLeagueIds.size > 0 ? Array.from(allLeagueIds)[0] : null);

    // 1. Actualizar Datos Básicos
    const baseUpdatePayload: Record<string, unknown> = {
        name: formData.name,
        description: formData.description,
        slug: cleanSlug,
        image_url: formData.image_url,
        team_id: formData.team_id || null,
        league_id: primaryLeagueId,
        category_id: formData.category_id || null,
        brand_id: formData.brand_id && formData.brand_id !== 'pending' ? formData.brand_id : null,
        gender: formData.gender || null,
        active: formData.active,
        featured: formData.featured,
        allows_customization: formData.allows_customization,
        sort_order: formData.sort_order,
        season: formData.season || null,
        model_group: formData.model_group?.trim() || null,
        color_name: formData.color_name?.trim() || null,
        color_hex: formData.color_hex?.trim() || null,
    };

    let { error: prodError } = await supabase
        .from('products')
        .update(baseUpdatePayload)
        .eq('id', id);

    if (prodError && /model_group|color_name|color_hex/i.test(prodError.message || '')) {
        if (formData.model_group?.trim() || formData.color_name?.trim()) {
            throw new Error(
                'Falta ejecutar la migración SQL de tenis (20261128_sneakers_model_group.sql) en Supabase.'
            );
        }
        delete baseUpdatePayload.model_group;
        delete baseUpdatePayload.color_name;
        delete baseUpdatePayload.color_hex;
        const retry = await supabase.from('products').update(baseUpdatePayload).eq('id', id);
        prodError = retry.error;
    }

    if (prodError) throw prodError;

    // 2. Sincronizar Parches
    await supabase.from('product_patches').delete().eq('product_id', id);
    if (productPatches.size > 0) {
        const patchesPayload = Array.from(productPatches).map((pid) => ({
            product_id: id,
            patch_id: pid,
        }));
        await supabase.from('product_patches').insert(patchesPayload);
    }

    // 3. Sincronizar Ligas
    await supabase.from('product_leagues').delete().eq('product_id', id);
    if (allLeagueIds.size > 0) {
        const leaguesPayload = Array.from(allLeagueIds).map((lid) => ({
            product_id: id,
            league_id: lid,
        }));
        await supabase.from('product_leagues').insert(leaguesPayload);
    }

    // 4. Sincronizar Imágenes Adicionales
    await supabase.from('product_images').delete().eq('product_id', id);
    if (productImages.length > 0) {
        const imagesPayload = productImages.map((img, i) => ({
            product_id: id,
            image_url: img.image_url,
            sort_order: i,
        }));
        await supabase.from('product_images').insert(imagesPayload);
    }

    // 5. Sincronizar Jugadores de esta Camisa (product_players)
    await supabase.from('product_players').delete().eq('product_id', id);
    if (selectedPlayerIds.size > 0) {
        const playersMap = new Map(teamPlayers.map((p) => [p.id, p]));
        const playersPayload = Array.from(selectedPlayerIds).map((pid) => ({
            product_id: id,
            player_id: pid,
            sort_order: playersMap.get(pid)?.number ?? 0,
        }));
        await supabase.from('product_players').insert(playersPayload);
    }

    // 6. Sincronizar Variantes
    const currentVariantIds = new Set(variants.filter((v) => v.id).map((v) => v.id!));
    const { data: existingVariants } = await supabase
        .from('product_variants')
        .select('id')
        .eq('product_id', id);

    for (const ev of existingVariants || []) {
        if (!currentVariantIds.has(ev.id)) {
            await supabase.from('product_variants').delete().eq('id', ev.id);
        }
    }

    for (const v of variants) {
        let variantId = v.id;
        if (variantId) {
            await supabase
                .from('product_variants')
                .update({
                    version: v.version,
                    price: v.price,
                    active: v.active,
                    original_price: v.original_price,
                    active_original_price: v.active_original_price,
                })
                .eq('id', variantId);
        } else {
            const { data: newV, error: inError } = await supabase
                .from('product_variants')
                .insert({
                    product_id: id,
                    version: v.version,
                    price: v.price,
                    active: v.active,
                    original_price: v.original_price,
                    active_original_price: v.active_original_price,
                })
                .select('id')
                .single();

            if (inError) throw inError;
            variantId = newV.id;
        }

        if (variantId) {
            await saveVariantCost(supabase, variantId, v.cost);
            await supabase.from('variant_sizes').delete().eq('variant_id', variantId);
            if (v.sizeIds.size > 0) {
                const sizesPayload = Array.from(v.sizeIds).map((sid) => ({
                    variant_id: variantId,
                    size_id: sid,
                    active: true,
                }));
                await supabase.from('variant_sizes').insert(sizesPayload);
            }
        }
    }

    // 7. Sincronizar orden único de destacados
    await syncFeaturedOrderAction({
        targetProductId: id,
        targetOrder: formData.sort_order,
        isFeatured: formData.featured,
    });

    clearProductCache();
    await revalidateProduct(cleanSlug);

    return cleanSlug;
}

/**
 * Crea un nuevo producto y todas sus dependencias relacionadas en la base de datos
 */
export async function createProduct(
    supabase: SupabaseClient,
    params: CreateProductParams
): Promise<{ id: string; slug: string }> {
    const {
        formData,
        productPatches,
        selectedLeagues,
        productImages,
        selectedPlayerIds,
        teamPlayers,
        variants,
    } = params;

    const rawSlug = formData.slug || formData.name;
    const cleanSlug = await generateUniqueSlug(supabase, rawSlug);
    const allLeagueIds = new Set<string>(selectedLeagues);
    if (formData.league_id) allLeagueIds.add(formData.league_id);
    const primaryLeagueId =
        formData.league_id || (allLeagueIds.size > 0 ? Array.from(allLeagueIds)[0] : null);

    // 1. Insertar Registro Principal de Producto
    const baseInsertPayload: Record<string, unknown> = {
        name: formData.name,
        description: formData.description,
        slug: cleanSlug,
        image_url: formData.image_url,
        team_id: formData.team_id || null,
        league_id: primaryLeagueId,
        category_id: formData.category_id || null,
        brand_id: formData.brand_id && formData.brand_id !== 'pending' ? formData.brand_id : null,
        gender: formData.gender || null,
        active: formData.active,
        featured: formData.featured,
        allows_customization: formData.allows_customization,
        sort_order: formData.sort_order,
        season: formData.season || null,
        model_group: formData.model_group?.trim() || null,
        color_name: formData.color_name?.trim() || null,
        color_hex: formData.color_hex?.trim() || null,
    };

    let { data: newProd, error: prodError } = await supabase
        .from('products')
        .insert(baseInsertPayload)
        .select('id')
        .single();

    if (prodError && /model_group|color_name|color_hex/i.test(prodError.message || '')) {
        if (formData.model_group?.trim() || formData.color_name?.trim()) {
            throw new Error(
                'Falta ejecutar la migración SQL de tenis (20261128_sneakers_model_group.sql) en Supabase.'
            );
        }
        delete baseInsertPayload.model_group;
        delete baseInsertPayload.color_name;
        delete baseInsertPayload.color_hex;
        const retry = await supabase.from('products').insert(baseInsertPayload).select('id').single();
        newProd = retry.data;
        prodError = retry.error;
    }

    if (prodError || !newProd) throw prodError || new Error('No se pudo crear el producto');
    const createdId = newProd.id;

    // 2. Insertar Parches
    if (productPatches.size > 0) {
        const patchesPayload = Array.from(productPatches).map((pid) => ({
            product_id: createdId,
            patch_id: pid,
        }));
        const { error: patchError } = await supabase
            .from('product_patches')
            .insert(patchesPayload);
        if (patchError) throw patchError;
    }

    // 3. Insertar Ligas Adicionales
    if (allLeagueIds.size > 0) {
        const leaguesPayload = Array.from(allLeagueIds).map((lid) => ({
            product_id: createdId,
            league_id: lid,
        }));
        const { error: leagueError } = await supabase
            .from('product_leagues')
            .insert(leaguesPayload);
        if (leagueError) throw leagueError;
    }

    // 4. Insertar Imágenes Adicionales
    if (productImages.length > 0) {
        const imagesPayload = productImages.map((img, i) => ({
            product_id: createdId,
            image_url: img.image_url,
            sort_order: i,
        }));
        const { error: imgError } = await supabase.from('product_images').insert(imagesPayload);
        if (imgError) throw imgError;
    }

    // 5. Insertar Jugadores de esta Camisa (product_players)
    if (selectedPlayerIds.size > 0) {
        const playersMap = new Map(teamPlayers.map((p) => [p.id, p]));
        const playersPayload = Array.from(selectedPlayerIds).map((pid) => ({
            product_id: createdId,
            player_id: pid,
            sort_order: playersMap.get(pid)?.number ?? 0,
        }));
        const { error: plError } = await supabase
            .from('product_players')
            .insert(playersPayload);
        if (plError) throw plError;
    }

    // 6. Insertar Variantes y Tallas
    for (const v of variants) {
        const { data: newV, error: inError } = await supabase
            .from('product_variants')
            .insert({
                product_id: createdId,
                version: v.version,
                price: v.price,
                active: v.active,
                original_price: v.original_price,
                active_original_price: v.active_original_price,
            })
            .select('id')
            .single();

        if (inError) throw inError;

        await saveVariantCost(supabase, newV.id, v.cost);

        if (newV && newV.id && v.sizeIds.size > 0) {
            const sizesPayload = Array.from(v.sizeIds).map((sid) => ({
                variant_id: newV.id,
                size_id: sid,
                active: true,
            }));
            const { error: sizesError } = await supabase
                .from('variant_sizes')
                .insert(sizesPayload);
            if (sizesError) throw sizesError;
        }
    }

    // 7. Sincronizar orden único de destacados si aplica
    if (formData.featured) {
        await syncFeaturedOrderAction({
            targetProductId: createdId,
            targetOrder: formData.sort_order,
            isFeatured: true,
        });
    }

    clearProductCache();
    await revalidateProduct(cleanSlug);

    return { id: createdId, slug: cleanSlug };
}

/**
 * Crea una copia inactiva del producto con todo lo que se ve en el editor: versiones con costo y tallas,
 * galería, ligas, parches y jugadores. No hereda el destacado, para no mover el orden de la portada.
 */
export async function duplicateProduct(
    supabase: SupabaseClient,
    id: string
): Promise<{ id: string; slug: string }> {
    const [source, playersRes] = await Promise.all([
        fetchProductForEdit(supabase, id),
        supabase.from('product_players').select('player_id, sort_order').eq('product_id', id),
    ]);
    if (playersRes.error) throw playersRes.error;

    // createProduct ordena a los jugadores por su número: se conserva el orden del original
    const teamPlayers: AdminPlayer[] = (playersRes.data ?? []).map((p) => ({
        id: p.player_id,
        name: '',
        number: p.sort_order,
        active: true,
    }));

    return createProduct(supabase, {
        ...source,
        teamPlayers,
        formData: {
            ...source.formData,
            name: `${source.formData.name} (Copia)`,
            slug: `${source.formData.slug || source.formData.name}-copia`,
            active: false,
            featured: false,
            sort_order: 0,
        },
    });
}

/**
 * Elimina definitivamente un producto y sus dependencias (o lo mueve a Papelera si tiene pedidos históricos)
 */
export async function deleteProductById(
    _supabase: SupabaseClient,
    id: string,
    slug: string
): Promise<{ softDeleted?: boolean; message?: string }> {
    const res = await deleteProductPermanentlyAction(id, slug, { fallbackToTrash: true });
    if (!res.success) {
        throw new Error(res.error || 'Error al eliminar producto');
    }

    clearProductCache();
    return {
        softDeleted: res.softDeleted,
        message: res.message,
    };
}
