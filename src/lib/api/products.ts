import type { SupabaseClient } from '@supabase/supabase-js';
import { Product, SupabaseRawProduct } from '../types';
import { supabase } from '../supabase/client';
import { adaptSupabaseProductToProduct } from './adapters';
import { getCached } from './cache';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function fetchAllProductPatchRelations(): Promise<
    Array<{ product_id: string; patch_id: string }>
> {
    const PAGE = 1000;
    const rows: Array<{ product_id: string; patch_id: string }> = [];
    try {
        for (let from = 0; ; from += PAGE) {
            const { data, error } = await supabase
                .from('product_patches')
                .select('product_id, patch_id')
                .range(from, from + PAGE - 1);
            if (error || !data) break;
            rows.push(...(data as Array<{ product_id: string; patch_id: string }>));
            if (data.length < PAGE) break;
        }
    } catch {
        // Fallback silencioso
    }
    return rows;
}

async function fetchCatalogFromSupabase(): Promise<Product[]> {
    const [productsRes, productPatchRows, patchesRes] = await Promise.all([
        supabase
            .from('products')
            .select(`
                id,
                name,
                slug,
                description,
                image_url,
                featured,
                sort_order,
                trending_until,
                category_id,
                league_id,
                team_id,
                brand_id,
                teams ( name, logo_url ),
                brands ( name, slug, logo_url ),
                product_variants (
                    id,
                    version,
                    price,
                    active,
                    original_price,
                    active_original_price
                ),
                product_leagues ( league_id ),
                season,
                gender,
                color_name,
                allows_customization
            `)
            .eq('active', true)
            .is('deleted_at', null)
            .order('name', { ascending: true }),
        fetchAllProductPatchRelations(),
        supabase
            .from('patches')
            .select('id, name')
            .eq('active', true)
            .then(
                (res) => res,
                () => ({ data: null })
            ),
    ]);

    if (productsRes.error) {
        console.error('Error fetching catalog from Supabase:', productsRes.error);
        throw productsRes.error;
    }

    const patchNameById = new Map<string, string>();
    for (const patch of (patchesRes.data ?? []) as Array<{ id: string; name: string }>) {
        if (patch?.id && patch?.name) patchNameById.set(patch.id, patch.name);
    }

    const patchNamesByProduct = new Map<string, string[]>();
    for (const rel of productPatchRows) {
        const patchName = patchNameById.get(rel.patch_id);
        if (!patchName) continue;
        const list = patchNamesByProduct.get(rel.product_id) ?? [];
        if (!list.includes(patchName)) list.push(patchName);
        patchNamesByProduct.set(rel.product_id, list);
    }

    return (productsRes.data || []).map((raw) => {
        const adapted = adaptSupabaseProductToProduct(raw as SupabaseRawProduct);
        const patchNames = patchNamesByProduct.get(adapted.id);
        if (patchNames && patchNames.length > 0) {
            adapted.patch_names = patchNames;
        }
        return adapted;
    });
}

async function fetchFeaturedFromSupabase(): Promise<Product[]> {
    const { data, error } = await supabase
        .from('products')
        .select(`
            id,
            name,
            slug,
            image_url,
            featured,
            sort_order,
            team_id,
            category_id,
            league_id,
            brand_id,
            trending_until,
            season,
            allows_customization,
            teams ( id, name, logo_url ),
            brands ( name, slug, logo_url ),
            product_variants ( id, version, price, active ),
            product_leagues ( league_id )
        `)
        .eq('active', true)
        .is('deleted_at', null)
        .eq('featured', true)
        .order('sort_order', { ascending: true });

    if (error) {
        console.error('Error fetching featured from Supabase:', error);
        throw error;
    }

    return (data || []).map(adaptSupabaseProductToProduct);
}

/** 🏪 Obtener catálogo completo cacheado */
export async function getCatalog(): Promise<Product[]> {
    return getCached<Product[]>('catalog_v2', () => fetchCatalogFromSupabase());
}

/** ⭐ Obtener productos destacados */
export async function getFeatured(): Promise<Product[]> {
    return getCached<Product[]>('featured_v5', () => fetchFeaturedFromSupabase());
}

/** ⚡ Obtener productos por lista de IDs de equipos (para Matchday y filtros especiales) */
export async function fetchProductsByTeamIds(teamIds: string[]): Promise<Product[]> {
    if (!teamIds || teamIds.length === 0) return [];
    try {
        const validTeamUuids = teamIds.filter(
            (id) => typeof id === 'string' && UUID_REGEX.test(id.trim())
        );
        if (validTeamUuids.length === 0) return [];

        const { data, error } = await supabase
            .from('products')
            .select(`
                id,
                name,
                slug,
                image_url,
                featured,
                sort_order,
                team_id,
                category_id,
                league_id,
                brand_id,
                trending_until,
                season,
                allows_customization,
                teams ( id, name, logo_url ),
                brands ( name, slug, logo_url ),
                product_variants (
                    id,
                    version,
                    price,
                    active,
                    original_price,
                    active_original_price
                ),
                product_leagues ( league_id )
            `)
            .eq('active', true)
            .is('deleted_at', null)
            .in('team_id', validTeamUuids)
            .order('featured', { ascending: false })
            .order('sort_order', { ascending: true });

        if (error) {
            console.error('Error fetching matchday products by team IDs:', error);
            return [];
        }

        return (data || []).map(adaptSupabaseProductToProduct);
    } catch (err) {
        console.error('Error in fetchProductsByTeamIds:', err);
        return [];
    }
}

/** 🧩 Obtener versiones, tallas ordenadas y parches de un producto */
/** `client`: pasar el del servidor al llamarla desde una página. */
export async function getProductOptionsFromSupabase(productId: string, client: SupabaseClient = supabase) {
    async function fetchVariantsChain() {
        const { data: variants, error: variantsError } = await client
            .from('product_variants')
            .select('id, version')
            .eq('product_id', productId)
            .eq('active', true);

        if (variantsError) throw variantsError;

        const versionesMap: Record<string, string> = {};
        (variants ?? []).forEach((v) => {
            if (!versionesMap[v.version]) {
                versionesMap[v.version] = v.id;
            }
        });

        const versiones = Object.entries(versionesMap).map(([label, id]) => ({ id, label }));
        const variantIds = (variants ?? []).map((v) => v.id);

        let tallas: { id: string; label: string; additional_cost: number }[] = [];
        const variantSizesMap: Record<string, string[]> = {};

        if (variantIds.length > 0) {
            const { data: variantSizes, error: vsError } = await client
                .from('variant_sizes')
                .select('variant_id, size_id')
                .in('variant_id', variantIds)
                .eq('active', true);

            if (vsError) throw vsError;

            (variantSizes || []).forEach((vs) => {
                if (!variantSizesMap[vs.variant_id]) {
                    variantSizesMap[vs.variant_id] = [];
                }
                variantSizesMap[vs.variant_id].push(vs.size_id);
            });

            const sizeIds = [...new Set(variantSizes?.map((vs) => vs.size_id))];

            if (sizeIds.length > 0) {
                const { data: sizes, error: sizesError } = await client
                    .from('sizes')
                    .select('id, label, additional_cost, sort_order')
                    .in('id', sizeIds)
                    .eq('active', true)
                    .order('sort_order');

                if (sizesError) throw sizesError;

                const { sortStorefrontSizes } = await import('@/lib/utils/shoeSizes');
                const typedSizes = (sizes || []) as Array<{
                    id: string;
                    label: string;
                    additional_cost?: number | null;
                    sort_order?: number | null;
                }>;
                tallas = sortStorefrontSizes(typedSizes).map((s) => ({
                    id: s.id,
                    label: s.label,
                    additional_cost: s.additional_cost || 0,
                }));
            }
        }

        return { versiones, tallas, variantSizesMap };
    }

    async function fetchPatchesChain() {
        const { data: productPatches, error: ppError } = await client
            .from('product_patches')
            .select('patch_id')
            .eq('product_id', productId);

        if (ppError) throw ppError;

        const patchIds = [...new Set(productPatches.map((pp) => pp.patch_id))];
        if (patchIds.length === 0) return [];

        const { data: patches, error: patchesError } = await client
            .from('patches')
            .select('id, name')
            .in('id', patchIds)
            .eq('active', true);

        if (patchesError) throw patchesError;

        return patches.map((p) => ({ id: p.id, label: p.name }));
    }

    const [variantsResult, parches] = await Promise.all([
        fetchVariantsChain(),
        fetchPatchesChain(),
    ]);

    return {
        versiones: variantsResult.versiones,
        tallas: variantsResult.tallas,
        parches,
        variantSizesMap: variantsResult.variantSizesMap,
    };
}

/** 🔍 Obtener producto por ID o Slug */
export async function getProductById(idOrSlug: string): Promise<Product> {
    if (!idOrSlug) throw new Error('ID/Slug no proporcionado');

    const isUUID = UUID_REGEX.test(idOrSlug);

    const query = supabase
        .from('products')
        .select(`
            id,
            name,
            slug,
            description,
            image_url,
            featured,
            allows_customization,
            team_id,
            category_id,
            league_id,
            brand_id,
            teams ( name, logo_url ),
            brands ( name, slug, logo_url ),
            product_variants (
                id,
                version,
                price,
                active,
                original_price,
                active_original_price
            )
        `)
        .eq('active', true)
        .is('deleted_at', null);

    if (isUUID) {
        const { data, error } = await query.eq('id', idOrSlug).single();
        if (error) {
            console.warn(`Producto no encontrado(${idOrSlug}): `, error.message);
            throw error;
        }
        return adaptSupabaseProductToProduct(data);
    }

    let decoded = idOrSlug;
    try {
        decoded = decodeURIComponent(idOrSlug);
    } catch {
        decoded = idOrSlug;
    }
    const sanitizeSlug = (s: string) =>
        (s || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/\p{Diacritic}/gu, '')
            .replace(/ñ/g, 'n')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '');

    const candidates = Array.from(
        new Set([idOrSlug, decoded, sanitizeSlug(idOrSlug), sanitizeSlug(decoded)])
    ).filter(Boolean);

    const { data, error } = await query.in('slug', candidates).limit(1);

    if (error || !data || data.length === 0) {
        console.warn(`Producto no encontrado(${idOrSlug}): `, error?.message || 'No data');
        throw error || new Error('Producto no encontrado');
    }

    return adaptSupabaseProductToProduct(data[0]);
}
