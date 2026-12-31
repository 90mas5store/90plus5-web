import { MetadataRoute } from 'next'
import { createAdminClient } from '@/lib/supabase/admin'
import { publicSupabase } from '@/lib/supabase/public'
import { INFO_ROUTES } from '@/lib/config/routes'
import { SITE_URL } from '@/lib/config/site'
import { shareImageUrl } from '@/lib/images/shareImage'
import {
    catalogPathFor,
    entityUrlValue,
    isPathSlug,
    leaguePathFor,
    teamPathFor,
    type CatalogPrimaryKey,
} from '@/lib/seo/catalogRoutes'

const BASE_URL = SITE_URL

export const revalidate = 3600 // Revalidate every hour

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    // 1. Rutas Estáticas Principales y de Confianza
    const staticRoutes: MetadataRoute.Sitemap = [
        { url: BASE_URL, lastModified: new Date(), changeFrequency: 'daily', priority: 1.0 },
        { url: `${BASE_URL}/catalogo`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.95 },
        { url: `${BASE_URL}${INFO_ROUTES.tracking}`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.85 },
        { url: `${BASE_URL}${INFO_ROUTES.shipping}`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.8 },
        { url: `${BASE_URL}${INFO_ROUTES.help}`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.8 },
        { url: `${BASE_URL}${INFO_ROUTES.contact}`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.6 },
        { url: `${BASE_URL}${INFO_ROUTES.terms}`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.4 },
        { url: `${BASE_URL}${INFO_ROUTES.privacy}`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.4 },
    ]

    try {
        let supabase: any;
        try {
            supabase = createAdminClient();
        } catch {
            supabase = publicSupabase;
        }

        // 2. Productos activos (Prioridad máxima después del inicio)
        const { data: products, error: productsError } = await supabase
            .from('products')
            .select('id, slug, created_at, featured, image_url, team_id, league_id, category_id, brand_id')
            .eq('active', true)
            .is('deleted_at', null);
        // Un error aquí deja el sitemap sin productos: que quede registrado
        if (productsError) console.error('[sitemap] Error consultando productos:', productsError.message);

        const productRoutes: MetadataRoute.Sitemap = (products || [])
            .filter((p: any) => Boolean(p.slug))
            .map((product: any) => {
                // products no tiene updated_at: se usa created_at (antes la consulta fallaba y no salía ningún producto)
                const lastMod = product.created_at ? new Date(product.created_at) : new Date();
                return {
                    url: `${BASE_URL}/producto/${product.slug}`,
                    lastModified: isNaN(lastMod.getTime()) ? new Date() : lastMod,
                    changeFrequency: 'daily',
                    priority: product.featured ? 0.95 : 0.9,
                    ...(product.image_url ? {
                        images: [shareImageUrl(product.image_url)],
                    } : {}),
                };
            });

        // 3–6. Páginas limpias de equipo, liga, categoría y marca (/camisetas/x, /ligas/x…).
        // Solo las que tienen productos activos: una página vacía es contenido "pobre" para Google.
        const productsByEntity: Record<CatalogPrimaryKey, Set<string>> = {
            equipo: new Set((products || []).map((p: any) => p.team_id).filter(Boolean)),
            liga: new Set((products || []).map((p: any) => p.league_id).filter(Boolean)),
            // (abajo se suman las ligas asignadas vía product_leagues)
            categoria: new Set((products || []).map((p: any) => p.category_id).filter(Boolean)),
            marca: new Set((products || []).map((p: any) => p.brand_id).filter(Boolean)),
        };

        // Ligas asignadas a productos activos vía la tabla intermedia product_leagues
        const activeProductIds = new Set((products || []).map((p: any) => p.id));
        const leagueCatPairs = new Set<string>();
        const teamLeaguePairs = new Set<string>();
        const teamLeagueCatTriples = new Set<string>();
        const productInfoMap = new Map<string, { teamId: string | null; catId: string | null }>();
        (products || []).forEach((p: any) => {
            productInfoMap.set(p.id, { teamId: p.team_id || null, catId: p.category_id || null });
            if (p.league_id && p.category_id) leagueCatPairs.add(`${p.league_id}:${p.category_id}`);
            if (p.team_id && p.league_id) {
                teamLeaguePairs.add(`${p.team_id}:${p.league_id}`);
                if (p.category_id) teamLeagueCatTriples.add(`${p.team_id}:${p.league_id}:${p.category_id}`);
            }
        });
        const { data: productLeagues } = await supabase.from('product_leagues').select('product_id, league_id');
        (productLeagues || []).forEach((pl: any) => {
            if (activeProductIds.has(pl.product_id)) {
                productsByEntity.liga.add(pl.league_id);
                const info = productInfoMap.get(pl.product_id);
                if (info?.catId) leagueCatPairs.add(`${pl.league_id}:${info.catId}`);
                if (info?.teamId) {
                    teamLeaguePairs.add(`${info.teamId}:${pl.league_id}`);
                    if (info.catId) teamLeagueCatTriples.add(`${info.teamId}:${pl.league_id}:${info.catId}`);
                }
            }
        });

        const ENTITY_SOURCES: { key: CatalogPrimaryKey; table: string; priority: number }[] = [
            { key: 'categoria', table: 'categories', priority: 0.8 },
            { key: 'liga', table: 'leagues', priority: 0.75 },
            { key: 'equipo', table: 'teams', priority: 0.8 },
            { key: 'marca', table: 'brands', priority: 0.7 },
        ];

        const seenEntityUrls = new Set<string>();
        const entityRoutes: MetadataRoute.Sitemap = (
            await Promise.all(
                ENTITY_SOURCES.map(async ({ key, table, priority }) => {
                    const select =
                        key === 'equipo'
                            ? 'id, name, slug, league_id, leagues(id, slug, category_id, categories(slug))'
                            : key === 'liga'
                            ? 'id, name, slug, category_id, categories(slug)'
                            : 'id, name, slug';
                    const { data } = await supabase.from(table).select(select).is('deleted_at', null);
                    return (data || [])
                        .filter((row: any) => productsByEntity[key].has(row.id))
                        .map((row: any) => {
                            const slug = entityUrlValue({ id: row.id, slug: row.slug, name: row.name });
                            if (!isPathSlug(slug)) return null;
                            let path: string;
                            if (key === 'equipo') {
                                const league = Array.isArray(row.leagues) ? row.leagues[0] : row.leagues;
                                const cat = league
                                    ? Array.isArray(league.categories)
                                        ? league.categories[0]
                                        : league.categories
                                    : null;
                                const hasInLeague =
                                    Boolean(row.league_id) && teamLeaguePairs.has(`${row.id}:${row.league_id}`);
                                const hasInCat =
                                    hasInLeague &&
                                    Boolean(league?.category_id) &&
                                    teamLeagueCatTriples.has(`${row.id}:${row.league_id}:${league.category_id}`);
                                path = teamPathFor(
                                    slug,
                                    hasInLeague ? league?.slug : null,
                                    hasInCat ? cat?.slug : null
                                );
                            } else if (key === 'liga') {
                                const cat = Array.isArray(row.categories) ? row.categories[0] : row.categories;
                                const hasInCat =
                                    Boolean(row.category_id) && leagueCatPairs.has(`${row.id}:${row.category_id}`);
                                path = leaguePathFor(slug, hasInCat ? cat?.slug : null);
                            } else {
                                path = catalogPathFor(key, slug);
                            }
                            const url = `${BASE_URL}${path}`;
                            if (seenEntityUrls.has(url)) return null;
                            seenEntityUrls.add(url);
                            return {
                                url,
                                lastModified: new Date(),
                                changeFrequency: 'weekly' as const,
                                priority,
                            };
                        })
                        .filter((item): item is NonNullable<typeof item> => Boolean(item));
                })
            )
        ).flat();

        // Productos van PRIMERO después de las rutas estáticas
        const allRoutes = [
            ...staticRoutes,
            ...productRoutes,
            ...entityRoutes,
        ];
        const uniqueRoutes = Array.from(new Map(allRoutes.map((r) => [r.url, r])).values());
        return uniqueRoutes;
    } catch (error) {
        console.warn('Error generating sitemap:', error);
        return staticRoutes;
    }
}
