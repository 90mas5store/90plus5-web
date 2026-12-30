import { supabase } from '../supabase/client';

/** Lo que se está viendo antes de filtrar: una categoría, una liga, un equipo o una marca. */
export interface CatalogContext {
    categoryId?: string;
    leagueId?: string;
    teamIds: string[];
    brandId?: string;
}

/** Productos asignados a la liga además de su liga principal. */
export async function getLeagueProductIds(leagueId?: string): Promise<string[]> {
    if (!leagueId) return [];
    const { data } = await supabase.from('product_leagues').select('product_id').eq('league_id', leagueId);
    return (data || []).map((row: { product_id: string }) => row.product_id).filter(Boolean);
}

/** Productos a la venta de ese lugar del catálogo. */
export function queryCatalogContext(select: string, context: CatalogContext, leagueProductIds: string[]) {
    const { categoryId, leagueId, teamIds, brandId } = context;
    let query = supabase.from('products').select(select).eq('active', true).is('deleted_at', null);
    if (categoryId) query = query.eq('category_id', categoryId);
    if (teamIds.length === 1) query = query.eq('team_id', teamIds[0]);
    else if (teamIds.length > 1) query = query.in('team_id', teamIds);
    if (brandId) query = query.eq('brand_id', brandId);
    if (leagueId) {
        query =
            leagueProductIds.length > 0
                ? query.or(`league_id.eq.${leagueId},id.in.(${leagueProductIds.join(',')})`)
                : query.eq('league_id', leagueId);
    }
    return query;
}
