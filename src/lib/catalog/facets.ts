import { buildPriceRanges } from '@/lib/catalog/priceRanges';
import { getBrandsByCategory, getLowestPrices, getTeamsByCategory, getTeamsByLeague, type CatalogTeam } from '@/lib/api/config';
import type { Brand } from '@/lib/types';

/** Equipos, marcas y rangos de precio para navegar dentro de una liga o categoría. */
export interface CatalogFacets {
    /** Selección a la que pertenecen */
    key: string;
    teams: CatalogTeam[];
    brands: Brand[];
    /** Rangos "mínimo-máximo" según los precios de lo que se está viendo */
    priceRanges: string[];
}

export function catalogFacetsKey(leagueId?: string | null, categoryId?: string | null): string {
    return `liga:${leagueId ?? ''}|categoria:${categoryId ?? ''}`;
}

/** Con una liga elegida solo aplican sus equipos; las marcas son de la categoría completa. */
export async function loadCatalogFacets(
    leagueId?: string | null,
    categoryId?: string | null
): Promise<CatalogFacets> {
    const key = catalogFacetsKey(leagueId, categoryId);
    const [teams, brands, prices] = await Promise.all([
        leagueId ? getTeamsByLeague(leagueId) : categoryId ? getTeamsByCategory(categoryId) : [],
        !leagueId && categoryId ? getBrandsByCategory(categoryId) : [],
        getLowestPrices(leagueId, categoryId).catch(() => []),
    ]);
    return { key, teams, brands, priceRanges: buildPriceRanges(prices.map(({ price }) => price)) };
}
