import { SupabaseClient } from '@supabase/supabase-js';
import { clearProductCache } from '@/lib/api';
import { deleteProductPermanentlyAction } from '@/app/admin/actions';
import { saveProductAction } from '@/app/admin/product-actions';
import { getVariantCost, VARIANT_COST_SELECT, type WithVariantCost } from '@/lib/catalog/variantCost';
import { buildSaveInput, type ProductDraft } from '@/lib/products/editor/productDraft';
import type { PricedVersion } from '@/lib/products/editor/typicalPrice';
import { getTeamBrandsMap } from '@/lib/teamBrandSettings';
import {
    AdminVariant,
    AdminPlayer,
    AdminProductFormData,
    CatalogItem,
    AdminSize,
    AdminPatch,
    DraftImage,
} from '@/types/adminProduct';

export interface FeaturedProduct {
    id: string;
    name: string;
    sort_order: number | null;
    teams?: { name: string } | { name: string }[] | null;
}

export interface ProductCatalogData {
    teams: CatalogItem[];
    leagues: CatalogItem[];
    categories: CatalogItem[];
    brands: CatalogItem[];
    allSizes: AdminSize[];
    allPatches: AdminPatch[];
    /** Precios a los que se vende hoy cada versión. */
    prices: PricedVersion[];
    featuredProducts: FeaturedProduct[];
    existingModelGroups: string[];
    existingColors: { name: string; hex: string }[];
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

type PriceRow = {
    version: string;
    price: number;
    products: { category_id: string | null } | { category_id: string | null }[] | null;
} & WithVariantCost;

/**
 * Carga todos los catálogos auxiliares necesarios para la edición de productos
 */
export async function fetchProductCatalogs(supabase: SupabaseClient): Promise<ProductCatalogData> {
    const [teamsRes, leaguesRes, catsRes, sizesRes, patchesRes, brandsRes, variantsRes, featuredRes, groupsRes] =
        await Promise.all([
            supabase.from('teams').select('id, name, league_id, country, deleted_at').order('name'),
            supabase.from('leagues').select('id, name, deleted_at').order('name'),
            supabase.from('categories').select('id, name, slug').order('name'),
            supabase
                .from('sizes')
                .select('id, label, sort_order, category_id, gender, additional_cost, active')
                .eq('active', true)
                .order('sort_order'),
            supabase.from('patches').select('id, name, category_id, competition_id').eq('active', true).order('name'),
            supabase.from('brands').select('id, name').eq('active', true).is('deleted_at', null).order('name'),
            supabase
                .from('product_variants')
                .select(`version, price, products!inner(category_id), ${VARIANT_COST_SELECT}`)
                .eq('active', true)
                .eq('products.active', true)
                .is('products.deleted_at', null),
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

    // Sin catálogos no se puede editar bien: mejor avisar que mostrar listas vacías
    const failed = [teamsRes, leaguesRes, catsRes, sizesRes, patchesRes, brandsRes].find((res) => res.error);
    if (failed) throw failed.error;

    const prices = ((variantsRes.data ?? []) as unknown as PriceRow[]).map((row): PricedVersion => {
        const product = Array.isArray(row.products) ? row.products[0] : row.products;
        return { version: row.version, categoryId: product?.category_id ?? null, price: Number(row.price), cost: getVariantCost(row) };
    });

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
        prices,
        featuredProducts: (featuredRes.data || []) as FeaturedProduct[],
        existingModelGroups,
        existingColors,
    };
}

/**
 * Carga los datos de un producto específico para edición
 */
export async function fetchProductForEdit(supabase: SupabaseClient, id: string): Promise<ProductDraft> {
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

    const variantIds: string[] = (product.product_variants || []).map((v: { id: string }) => v.id);
    const [patchesRes, playersRes, sizesRes, soldRes] = await Promise.all([
        supabase.from('product_patches').select('patch_id').eq('product_id', id),
        supabase.from('product_players').select('player_id, sort_order').eq('product_id', id),
        supabase.from('variant_sizes').select('variant_id, size_id').in('variant_id', variantIds).eq('active', true),
        supabase.from('order_items').select('variant_id').in('variant_id', variantIds),
    ]);

    // Si una parte no cargó, guardar la borraría: es mejor no abrir el producto
    const failed = patchesRes.error || playersRes.error || sizesRes.error;
    if (failed) throw failed;

    const productPatches = new Set<string>((patchesRes.data ?? []).map((p) => p.patch_id));
    const selectedPlayerIds = new Set<string>((playersRes.data ?? []).map((p) => p.player_id));
    const playerOrder = new Map<string, number>((playersRes.data ?? []).map((p) => [p.player_id, p.sort_order]));
    const soldVariantIds = new Set<string>((soldRes.data ?? []).map((item) => item.variant_id));
    const variantSizesMap: Record<string, string[]> = {};
    (sizesRes.data ?? []).forEach((vs) => (variantSizesMap[vs.variant_id] ??= []).push(vs.size_id));

    // Cargar Ligas
    const selectedLeagues = new Set<string>();
    if (product.product_leagues && product.product_leagues.length > 0) {
        product.product_leagues.forEach((pl: { league_id: string }) => selectedLeagues.add(pl.league_id));
    }
    if (product.league_id) selectedLeagues.add(product.league_id);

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
            sold: soldVariantIds.has(v.id),
        })
    );
    loadedVariants.sort((a, b) => a.price - b.price);

    // Cargar Galería de Imágenes
    const productImages: DraftImage[] = (product.product_images || [])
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
        playerOrder,
    };
}

/** Guarda el producto completo o nada. Sin id, lo crea. */
export async function saveProduct(
    draft: ProductDraft,
    teamPlayers: Pick<AdminPlayer, 'id' | 'number'>[],
    id?: string
): Promise<{ id: string; slug: string; hiddenVariants: number }> {
    const result = await saveProductAction(buildSaveInput(draft, teamPlayers, id));
    if (result.success === false) throw new Error(result.error);
    clearProductCache();
    return { id: result.id, slug: result.slug, hiddenVariants: result.hiddenVariants };
}

/**
 * Crea una copia inactiva del producto con todo lo que se ve en el editor: versiones con costo y tallas,
 * galería, ligas, parches y jugadores. No hereda el destacado, para no mover el orden de la portada.
 */
export async function duplicateProduct(
    supabase: SupabaseClient,
    id: string
): Promise<{ id: string; slug: string }> {
    const source = await fetchProductForEdit(supabase, id);

    const copy: ProductDraft = {
        ...source,
        variants: source.variants.map((variant) => ({ ...variant, id: undefined })),
        formData: {
            ...source.formData,
            name: `${source.formData.name} (Copia)`,
            slug: `${source.formData.slug || source.formData.name}-copia`,
            active: false,
            featured: false,
            sort_order: 0,
        },
    };
    return saveProduct(copy, []);
}

/**
 * Elimina definitivamente un producto y sus dependencias (o lo mueve a Papelera si tiene pedidos históricos)
 */
export async function deleteProductById(
    _supabase: SupabaseClient,
    id: string
): Promise<{ softDeleted?: boolean; message?: string }> {
    const res = await deleteProductPermanentlyAction(id, { fallbackToTrash: true });
    if (!res.success) {
        throw new Error(res.error || 'Error al eliminar producto');
    }

    clearProductCache();
    return {
        softDeleted: res.softDeleted,
        message: res.message,
    };
}
