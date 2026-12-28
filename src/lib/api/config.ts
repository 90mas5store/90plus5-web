import { Brand, Config, ShippingZone } from '../types';
import { supabase } from '../supabase/client';
import { getLeagueLogoUrl } from '../leagueLogos';
import { DEFAULT_SEARCH_SETTINGS, SearchSettingsConfig } from '../search/searchSettingsTypes';
import { getCached } from './cache';
import { entityUrlValue } from '../seo/catalogRoutes';

async function fetchConfigFromSupabase(): Promise<Config> {
    const [
        { data: categories, error: catError },
        { data: leagues, error: leagueError },
        { data: leagueCountsData },
    ] = await Promise.all([
        supabase
            .from('categories')
            .select('id,name,slug,order_index,icon_url')
            .eq('active', true)
            .order('order_index', { ascending: true }),

        supabase
            .from('leagues')
            .select('id,name,slug,image_url,category_id,active')
            .eq('active', true)
            .order('sort_order', { ascending: true }),

        supabase
            .from('products')
            .select('league_id')
            .eq('active', true)
            .is('deleted_at', null)
            .not('league_id', 'is', null),
    ]);

    if (catError) {
        console.error('Error fetching categories:', catError);
    }

    if (leagueError) {
        console.warn('Error fetching leagues (using fallback):', leagueError);
    }

    const countsMap = new Map<string, number>();
    (leagueCountsData ?? []).forEach((row: { league_id: string | null }) => {
        if (row.league_id) {
            countsMap.set(row.league_id, (countsMap.get(row.league_id) || 0) + 1);
        }
    });

    const adaptedCategorias = (categories ?? []).map((cat: Record<string, unknown>) => ({
        id: cat.id,
        nombre: cat.name,
        slug: cat.slug,
        order: cat.order_index,
        icon_url: cat.icon_url,
        hero_image_position_desktop: cat.hero_image_position_desktop || '50% 40%',
        hero_image_position_mobile: cat.hero_image_position_mobile || '50% 50%',
    }));

    const adaptedLigas = (leagues ?? []).map((league: Record<string, unknown>) => ({
        id: league.id,
        nombre: league.name,
        slug: league.slug,
        imagen: getLeagueLogoUrl(
            league.slug as string,
            league.name as string,
            league.image_url as string
        ),
        category_id: league.category_id,
        active: (league.active as boolean) ?? true,
        show_in_home: true,
        show_on_home: true,
        product_count: countsMap.get(league.id as string) || 0,
        hero_image_position_desktop:
            (league.hero_image_position_desktop as string) || '50% 40%',
        hero_image_position_mobile:
            (league.hero_image_position_mobile as string) || '50% 50%',
    }));

    const { data: brands, error: brandError } = await supabase
        .from('brands')
        .select('id, name, slug, logo_url, sort_order')
        .eq('active', true)
        .is('deleted_at', null)
        .order('sort_order', { ascending: true });

    if (brandError) {
        console.error('Error fetching brands:', brandError);
    }

    const adaptedMarcas: Brand[] = (brands ?? []).map((b: Record<string, unknown>) => ({
        id: b.id as string,
        name: b.name as string,
        slug: b.slug as string,
        logo_url: (b.logo_url as string) ?? null,
        sort_order: (b.sort_order as number) ?? 0,
    }));

    return {
        categorias: adaptedCategorias,
        ligas: adaptedLigas,
        marcas: adaptedMarcas,
    } as Config;
}

async function fetchShippingZonesFromSupabase(): Promise<ShippingZone[]> {
    const { data, error } = await supabase
        .from('shipping_zones')
        .select('*')
        .eq('is_active', true)
        .order('department', { ascending: true })
        .order('municipality', { ascending: true });

    if (error) {
        console.error('Error fetching shipping zones:', error);
        throw error;
    }

    return data as ShippingZone[];
}

/** ⚙️ Obtener configuración global (categorías, ligas, marcas) */
export async function getConfig(): Promise<Config> {
    return getCached<Config>('config_v5', () => fetchConfigFromSupabase());
}

/** 🖼️ Obtener Banners Home */
export async function getBanners() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return getCached<any[]>('banners', async () => {
        const { data, error } = await supabase
            .from('banners')
            .select('id, title, description, image_url, video_url, link_url, button_text')
            .eq('active', true)
            .eq('show_on_home', true)
            .order('sort_order', { ascending: true });

        if (error) {
            console.error('Error fetching banners:', error);
            return [];
        }
        return data;
    });
}

/** 🚚 Obtener zonas de envío (departamentos y municipios) */
export async function getShippingZones(): Promise<ShippingZone[]> {
    return getCached<ShippingZone[]>('shipping_zones', () => fetchShippingZonesFromSupabase());
}

/** 🔍 Obtener alias, sinónimos y accesos rápidos del buscador */
export async function getSearchSettingsClient(): Promise<SearchSettingsConfig> {
    return getCached<SearchSettingsConfig>('search_settings', async () => {
        try {
            if (typeof window !== 'undefined') {
                const res = await fetch('/api/search/settings');
                if (res.ok) {
                    const data = (await res.json()) as Partial<SearchSettingsConfig>;
                    if (Array.isArray(data.aliases) && Array.isArray(data.quickChips)) {
                        return {
                            aliases: data.aliases,
                            synonyms: Array.isArray(data.synonyms)
                                ? data.synonyms
                                : DEFAULT_SEARCH_SETTINGS.synonyms,
                            quickChips: data.quickChips,
                        };
                    }
                }
            }
        } catch (err) {
            console.warn('Fallback a search settings por defecto:', err);
        }
        return DEFAULT_SEARCH_SETTINGS;
    });
}

/** Equipo para la navegación del catálogo (el slug arma la URL limpia /camisetas/{slug}). */
export type CatalogTeam = { id: string; name: string; slug: string | null; logo_url: string | null };

/** 🏟️ Obtener equipos que tienen productos activos en una liga */
export async function getTeamsByLeague(leagueId: string): Promise<CatalogTeam[]> {
    const { data, error } = await supabase
        .from('products')
        .select('team_id, teams!inner(id, name, slug, logo_url), product_leagues!inner(league_id)')
        .eq('product_leagues.league_id', leagueId)
        .eq('active', true)
        .is('deleted_at', null)
        .not('team_id', 'is', null);

    if (error) {
        console.error('Error fetching teams by league:', error);
        return [];
    }

    const seen = new Set<string>();
    const teams: CatalogTeam[] = [];

    for (const row of data || []) {
        const team = Array.isArray(row.teams) ? row.teams[0] : row.teams;
        if (!team) continue;
        const cleanSlug = entityUrlValue({ id: team.id, slug: team.slug, name: team.name });
        if (!seen.has(cleanSlug)) {
            seen.add(cleanSlug);
            teams.push({ id: team.id, name: team.name, slug: cleanSlug, logo_url: team.logo_url });
        }
    }

    return teams.sort((a, b) => a.name.localeCompare(b.name));
}

/** Precio más bajo de cada producto activo de una liga, de una categoría o de todo el catálogo */
export async function getLowestPrices(
    leagueId?: string | null,
    categoryId?: string | null
): Promise<{ id: string; price: number }[]> {
    let query = supabase
        .from('products')
        .select('id, product_variants(price, active), product_leagues(league_id)')
        .eq('active', true)
        .is('deleted_at', null);
    if (leagueId) {
        query = supabase
            .from('products')
            .select('id, product_variants(price, active), product_leagues!inner(league_id)')
            .eq('active', true)
            .is('deleted_at', null)
            .eq('product_leagues.league_id', leagueId);
    }
    if (categoryId) query = query.eq('category_id', categoryId);

    const { data, error } = await query;
    if (error) {
        console.error('Error fetching catalog prices:', error);
        throw error;
    }
    return (data || [])
        .map((product) => ({
            id: product.id as string,
            price: Math.min(...(product.product_variants || []).filter((v) => v.active).map((v) => Number(v.price))),
        }))
        .filter(({ price }) => Number.isFinite(price));
}

/** 🏟️ Obtener equipos que tienen productos activos en una categoría */
export async function getTeamsByCategory(categoryId: string): Promise<CatalogTeam[]> {
    const { data, error } = await supabase
        .from('products')
        .select('team_id, teams!inner(id, name, slug, logo_url)')
        .eq('category_id', categoryId)
        .eq('active', true)
        .is('deleted_at', null)
        .not('team_id', 'is', null);

    if (error) {
        console.error('Error fetching teams by category:', error);
        return [];
    }

    const seen = new Set<string>();
    const teams: CatalogTeam[] = [];

    for (const row of data || []) {
        const team = Array.isArray(row.teams) ? row.teams[0] : row.teams;
        if (!team) continue;
        const cleanSlug = entityUrlValue({ id: team.id, slug: team.slug, name: team.name });
        if (!seen.has(cleanSlug)) {
            seen.add(cleanSlug);
            teams.push({ id: team.id, name: team.name, slug: cleanSlug, logo_url: team.logo_url });
        }
    }

    return teams.sort((a, b) => a.name.localeCompare(b.name));
}

/** 🏷️ Obtener marcas que tienen productos activos en una categoría */
export async function getBrandsByCategory(categoryId: string): Promise<Brand[]> {
    const { data, error } = await supabase
        .from('products')
        .select('brand_id, brands!inner(id, name, slug, logo_url)')
        .eq('category_id', categoryId)
        .eq('active', true)
        .is('deleted_at', null)
        .not('brand_id', 'is', null);

    if (error) {
        console.error('Error fetching brands by category:', error);
        return [];
    }

    const seen = new Set<string>();
    const brands: Brand[] = [];

    for (const row of data || []) {
        const brand = Array.isArray(row.brands) ? row.brands[0] : row.brands;
        if (brand && !seen.has(brand.id)) {
            seen.add(brand.id);
            brands.push({
                id: brand.id,
                name: brand.name,
                slug: brand.slug,
                logo_url: brand.logo_url,
            });
        }
    }

    return brands.sort((a, b) => a.name.localeCompare(b.name));
}
