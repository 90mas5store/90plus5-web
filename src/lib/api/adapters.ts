import { Product, SupabaseRawProduct } from '../types';
import { SearchSettingsConfig } from '../search/searchSettingsTypes';

export type SortOption =
    | 'relevance'
    | 'price_asc'
    | 'price_desc'
    | 'newest'
    | 'top_sellers'
    | 'alphabetical';

export interface CatalogParams {
    page?: number;
    limit?: number;
    query?: string;
    categoryId?: string;
    leagueId?: string;
    teamId?: string;
    brandId?: string;
    gender?: string;
    /** Color de la tienda (clave de COLOR_FAMILIES) */
    color?: string;
    /** Tipo de equipación (clave de KIT_TYPES) */
    kit?: string;
    sortBy?: SortOption;
    priceMin?: number;
    priceMax?: number;
    topSellerIds?: string[];
    /** Orden "Relevancia" calculado en el servidor (ventas, vistas y equipos prioritarios). */
    rankedIds?: string[];
    season?: string;
    size?: string;
    version?: string;
    searchSettings?: SearchSettingsConfig;
}

export function adaptSupabaseProductToProduct(raw: SupabaseRawProduct): Product {
    const variants = raw.product_variants || [];

    const basePrice =
        variants.length > 0
            ? Math.min(...variants.filter((v) => v.active).map((v) => v.price))
            : 0;

    const teams = Array.isArray(raw.teams) ? raw.teams[0] : raw.teams;
    const brand = Array.isArray(raw.brands) ? raw.brands[0] : raw.brands ?? null;

    return {
        id: raw.id,
        slug: raw.slug,
        equipo: teams?.name ?? '',
        logoEquipo: teams?.logo_url ?? undefined,
        modelo: raw.name,
        description: raw.description ?? null,
        precio: basePrice,
        imagen: raw.image_url,
        destacado: raw.featured ?? false,
        team_id: raw.team_id,
        category_id: raw.category_id,
        league_id: raw.league_id,
        league_ids:
            raw.product_leagues?.map((pl) => pl.league_id) ||
            (raw.league_id ? [raw.league_id] : []),
        brand_id: raw.brand_id ?? null,
        brand_name: brand?.name ?? null,
        brand_logo: brand?.logo_url ?? null,
        sort_order: raw.sort_order || 0,
        trending_until: raw.trending_until ?? null,
        season: raw.season,
        gender: raw.gender ?? null,
        model_group: raw.model_group ?? null,
        color_name: raw.color_name ?? null,
        color_hex: raw.color_hex ?? null,
        allows_customization: raw.allows_customization ?? true,
        product_variants: variants.map((v) => ({
            id: v.id,
            version: v.version,
            price: v.price,
            active: v.active,
            original_price: v.original_price,
            active_original_price: v.active_original_price,
        })),
    };
}

/** 🗓️ Extrae el año numérico desde la columna de base de datos `season` */
export function parseSeasonYear(season?: string | null): number | null {
    if (!season) return null;
    const str = String(season).trim();
    if (!str) return null;

    const match4 = str.match(/\b(20\d{2}|19\d{2})\b/);
    if (match4) return parseInt(match4[1], 10);

    const match2Slash = str.match(/\b(\d{2})\/(\d{2})\b/);
    if (match2Slash) {
        const y2 = parseInt(match2Slash[1], 10);
        return y2 < 50 ? 2000 + y2 : 1900 + y2;
    }

    return null;
}

/** 🔄 Comparador de temporadas: Nuevo a Viejo (Descendente), en blanco/null al final */
export function compareSeasonsNewestFirst(seasonA?: string | null, seasonB?: string | null): number {
    const strA = seasonA ? String(seasonA).trim() : '';
    const strB = seasonB ? String(seasonB).trim() : '';

    const hasA = strA.length > 0;
    const hasB = strB.length > 0;

    if (hasA && !hasB) return -1;
    if (!hasA && hasB) return 1;
    if (!hasA && !hasB) return 0;

    const yearA = parseSeasonYear(strA);
    const yearB = parseSeasonYear(strB);

    if (yearA !== null && yearB !== null && yearA !== yearB) {
        return yearB - yearA;
    }

    return strB.localeCompare(strA);
}
