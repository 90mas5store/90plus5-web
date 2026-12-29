import { unstable_cache } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/admin';
import { SITE_CONFIG } from '@/lib/config/site';
import {
    CATALOG_RANKING_KEY,
    INITIAL_CATALOG_RANKING,
    RANKING_VIEWS_DAYS,
    catalogRankingSchema,
    rankProducts,
    type CatalogRankingSettings,
    type RankableProduct,
} from '@/lib/config/catalogRanking';

export const CATALOG_RANKING_TAG = 'catalog-ranking';
const PAGE_SIZE = 1000;
const MAX_VIEW_PAGES = 20;
const CANCELLED_STATUS = /cancel/i;

type AdminClient = ReturnType<typeof createAdminClient>;

/** Lo que el admin guardó. Lanza un error si no se puede leer. */
export async function requireCatalogRanking(): Promise<CatalogRankingSettings> {
    const { data, error } = await createAdminClient()
        .from('store_settings')
        .select('value')
        .eq('key', CATALOG_RANKING_KEY)
        .maybeSingle();
    if (error) throw new Error(`No se pudo leer el orden del catálogo: ${error.message}`);
    return data?.value ? catalogRankingSchema.parse(data.value) : INITIAL_CATALOG_RANKING;
}

/** Equipos prioritarios: los elegidos en el admin o, si no hay elección, los del país de la tienda. */
export async function resolvePriorityTeamIds({ priorityTeamIds }: CatalogRankingSettings): Promise<string[]> {
    if (priorityTeamIds) return priorityTeamIds;
    const { data, error } = await createAdminClient().from('teams').select('id').ilike('country', SITE_CONFIG.country);
    if (error) throw error;
    return (data ?? []).map((team) => team.id as string);
}

async function countSales(db: AdminClient): Promise<Map<string, number>> {
    const { data, error } = await db
        .from('order_items')
        .select('product_id, quantity, orders!inner(status, archived_at)')
        .is('orders.archived_at', null)
        .not('product_id', 'is', null);
    if (error) throw error;

    const sales = new Map<string, number>();
    for (const row of data ?? []) {
        const order = Array.isArray(row.orders) ? row.orders[0] : row.orders;
        if (CANCELLED_STATUS.test((order as { status?: string } | null)?.status ?? '')) continue;
        sales.set(row.product_id, (sales.get(row.product_id) ?? 0) + (Number(row.quantity) || 1));
    }
    return sales;
}

/** Sesiones distintas por ficha: recargar la página no suma. */
async function countViews(db: AdminClient): Promise<Map<string, number>> {
    const since = new Date(Date.now() - RANKING_VIEWS_DAYS * 86_400_000).toISOString();
    const seen = new Set<string>();
    const views = new Map<string, number>();

    for (let page = 0; page < MAX_VIEW_PAGES; page++) {
        const { data, error } = await db
            .from('analytics_events')
            .select('session_id, slug:metadata->>slug')
            .eq('event_type', 'product_view')
            .gte('created_at', since)
            .order('created_at', { ascending: false })
            .order('id')
            .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);
        if (error) throw error;

        for (const row of (data ?? []) as unknown as { session_id: string; slug: string | null }[]) {
            const key = `${row.session_id}|${row.slug}`;
            if (!row.slug || seen.has(key)) continue;
            seen.add(key);
            views.set(row.slug, (views.get(row.slug) ?? 0) + 1);
        }
        if ((data?.length ?? 0) < PAGE_SIZE) break;
    }
    return views;
}

const computeRanking = unstable_cache(
    async (): Promise<string[]> => {
        const db = createAdminClient();
        const [products, sales, views, priority] = await Promise.all([
            db.from('products').select('id, slug, team_id, season, created_at').eq('active', true).is('deleted_at', null),
            countSales(db),
            countViews(db),
            requireCatalogRanking().then(resolvePriorityTeamIds),
        ]);
        if (products.error) throw products.error;
        return rankProducts((products.data ?? []) as RankableProduct[], {
            sales,
            views,
            priorityTeamIds: new Set(priority),
        });
    },
    ['catalog-ranking'],
    { revalidate: 3600, tags: [CATALOG_RANKING_TAG] }
);

/** Orden "Relevancia" del catálogo. Si falla devuelve [] y el catálogo usa el orden alfabético. */
export async function getCatalogRanking(): Promise<string[]> {
    try {
        return await computeRanking();
    } catch (error) {
        console.error('[catalogRanking]', error);
        return [];
    }
}
