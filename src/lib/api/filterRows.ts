import { toFilterRow, type FilterRow, type FilterableProduct } from '../catalog/filterOptions';
import type { CatalogParams } from './adapters';
import { getLeagueProductIds, queryCatalogContext } from './catalogContext';
import { resolveBrandSlugOrId, resolveTeamIdsBySlugOrId } from './catalogFilters';
import { getCatalogPaginated } from './catalogPaginated';

export type FilterRowsContext = Pick<CatalogParams, 'query' | 'categoryId' | 'leagueId' | 'teamId' | 'brandId'>;

/** Datos de todo lo que se está viendo, sin filtrar: de aquí salen las opciones de cada filtro. */
export async function getFilterRows(context: FilterRowsContext): Promise<FilterRow[]> {
    if (context.query?.trim()) {
        const { data } = await getCatalogPaginated({ ...context, limit: Number.MAX_SAFE_INTEGER });
        return data.map((product) => toFilterRow({ ...product, name: product.modelo }));
    }

    const [teamIds, brandId] = await Promise.all([
        resolveTeamIdsBySlugOrId(context.teamId),
        resolveBrandSlugOrId(context.brandId),
    ]);
    // La página de un equipo muestra todo lo suyo, igual que el listado
    const { categoryId, leagueId } = teamIds.length > 0 ? ({} as FilterRowsContext) : context;
    const { data, error } = await queryCatalogContext(
        'name, color_name, season, gender, product_variants ( version, price, active )',
        { categoryId, leagueId, teamIds, brandId },
        await getLeagueProductIds(leagueId)
    );
    if (error) throw error;
    return (data as unknown as FilterableProduct[]).map(toFilterRow);
}
