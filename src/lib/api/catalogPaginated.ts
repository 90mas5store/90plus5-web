import { Product, SiblingColorSummary, SupabaseRawProduct } from '../types';
import { supabase } from '../supabase/client';
import { searchCatalog, SearchExecutionMeta } from '../search/searchEngine';
import {
    CatalogParams,
    SortOption,
    adaptSupabaseProductToProduct,
    compareSeasonsNewestFirst,
} from './adapters';
import { getOrBuildSearchIndex, paginatedCache, SearchablePlayer } from './cache';
import { getCatalog } from './products';
import { getConfig, getLowestPrices, getSearchSettingsClient } from './config';
import { getSearchablePlayers } from './players';
import {
    resolveBrandSlugOrId,
    resolveProductIdsByGender,
    resolveProductIdsBySizeLabel,
    resolveProductIdsByVersion,
    resolveTeamIdsBySlugOrId,
} from './catalogFilters';

interface MetadataSortRow {
    id: string;
    name?: string | null;
    slug?: string | null;
    image_url?: string | null;
    season?: string | null;
    gender?: string | null;
    model_group?: string | null;
    color_name?: string | null;
    color_hex?: string | null;
    teams?: { name?: string } | Array<{ name?: string }> | null;
    brands?: { name?: string } | Array<{ name?: string }> | null;
}

function applyProductSort(
    list: Product[],
    sortBy: SortOption,
    topSellerIds: string[],
    includeAlphabetical = false
) {
    switch (sortBy) {
        case 'price_asc':
            list.sort(
                (a, b) => a.precio - b.precio || compareSeasonsNewestFirst(a.season, b.season)
            );
            break;
        case 'price_desc':
            list.sort(
                (a, b) => b.precio - a.precio || compareSeasonsNewestFirst(a.season, b.season)
            );
            break;
        case 'newest':
            list.sort(
                (a, b) =>
                    compareSeasonsNewestFirst(a.season, b.season) ||
                    (b.sort_order || 0) - (a.sort_order || 0)
            );
            break;
        case 'top_sellers':
            list.sort((a, b) => {
                const aIsTop = topSellerIds.includes(a.id) ? 0 : 1;
                const bIsTop = topSellerIds.includes(b.id) ? 0 : 1;
                if (aIsTop !== bIsTop) return aIsTop - bIsTop;
                if (aIsTop === 0 && bIsTop === 0) {
                    return topSellerIds.indexOf(a.id) - topSellerIds.indexOf(b.id);
                }
                return compareSeasonsNewestFirst(a.season, b.season);
            });
            break;
        case 'alphabetical':
            if (includeAlphabetical) {
                list.sort((a, b) => {
                    const groupA = (a.equipo || a.brand_name || '').toLowerCase().trim();
                    const groupB = (b.equipo || b.brand_name || '').toLowerCase().trim();
                    const groupCompare = groupA.localeCompare(groupB);
                    if (groupCompare !== 0) return groupCompare;
                    const seasonCompare = compareSeasonsNewestFirst(a.season, b.season);
                    if (seasonCompare !== 0) return seasonCompare;
                    return (a.modelo || '')
                        .toLowerCase()
                        .trim()
                        .localeCompare((b.modelo || '').toLowerCase().trim());
                });
            }
            break;
        default:
            break;
    }
}

/** 🚀 Obtener catálogo paginado con caché de 60s y motor de búsqueda unificado */
export async function getCatalogPaginated(
    params: CatalogParams
): Promise<{ data: Product[]; count: number; searchMeta?: SearchExecutionMeta }> {
    const {
        page = 1,
        limit = 24,
        query: searchQuery,
        teamId,
        brandId,
        gender,
        sortBy = 'relevance',
        priceMin,
        priceMax,
        topSellerIds = [],
        rankedIds = [],
        season,
        size,
        version,
        searchSettings: providedSearchSettings,
    } = params;

    const [resolvedTeamIds, resolvedBrandId] = await Promise.all([
        resolveTeamIdsBySlugOrId(teamId),
        resolveBrandSlugOrId(brandId),
    ]);
    // La página de un equipo muestra todo lo suyo: su liga y categoría son la ruta, no un filtro
    const { categoryId, leagueId } = resolvedTeamIds.length > 0 ? {} as CatalogParams : params;

    const isClient = typeof window !== 'undefined';
    const cacheKey =
        JSON.stringify({ ...params, searchSettings: undefined, rankedIds: undefined }) + '_v16_unified_search';
    const now = Date.now();

    if (isClient) {
        const cached = paginatedCache.get(cacheKey);
        if (cached && now - cached.timestamp < 60 * 1000) {
            return cached.data;
        }
    }

    // A) Modo Búsqueda Inteligente Unificada
    if (searchQuery && searchQuery.trim().length > 0) {
        const [catalog, config, players, resolvedSettings, genderIds, sizeIds] = await Promise.all(
            [
                getCatalog(),
                getConfig(),
                getSearchablePlayers().catch(() => [] as SearchablePlayer[]),
                providedSearchSettings
                    ? Promise.resolve(providedSearchSettings)
                    : getSearchSettingsClient(),
                gender ? resolveProductIdsByGender(gender) : Promise.resolve(null),
                size ? resolveProductIdsBySizeLabel(size) : Promise.resolve(null),
            ]
        );

        const searchIndex = getOrBuildSearchIndex(catalog, config, players, resolvedSettings);
        const searchOutput = searchCatalog(searchIndex, searchQuery, {
            productLimit: catalog.length,
        });

        let matchedProducts = searchOutput.products.map((sp) => sp.product);

        if (categoryId) {
            matchedProducts = matchedProducts.filter((p) => p.category_id === categoryId);
        }
        if (leagueId) {
            matchedProducts = matchedProducts.filter(
                (p) => p.league_id === leagueId || (p.league_ids && p.league_ids.includes(leagueId))
            );
        }
        if (resolvedTeamIds.length > 0) {
            matchedProducts = matchedProducts.filter((p) => Boolean(p.team_id) && resolvedTeamIds.includes(p.team_id as string));
        }
        if (resolvedBrandId) {
            matchedProducts = matchedProducts.filter((p) => p.brand_id === resolvedBrandId);
        }
        if (genderIds && gender) {
            matchedProducts = matchedProducts.filter(
                (p) =>
                    genderIds.has(p.id) ||
                    (p.gender && p.gender.toLowerCase() === gender.toLowerCase())
            );
        }
        if (sizeIds) {
            matchedProducts = matchedProducts.filter((p) => sizeIds.has(p.id));
        }
        if (version) {
            const lowerV = version.toLowerCase();
            const targetVersion =
                lowerV.includes('jugador') || lowerV.includes('player')
                    ? 'player'
                    : lowerV.includes('fan') || lowerV.includes('aficionado')
                    ? 'fan'
                    : lowerV;
            matchedProducts = matchedProducts.filter((p) =>
                p.product_variants?.some(
                    (v) => v.active !== false && v.version.toLowerCase().includes(targetVersion)
                )
            );
        }
        if (season) {
            const targetSeason = season.trim().toLowerCase().replace(/[\/\-_]/g, '');
            matchedProducts = matchedProducts.filter((p) => {
                if (!p.season) return false;
                const itemSeason = String(p.season).trim().toLowerCase().replace(/[\/\-_]/g, '');
                return itemSeason === targetSeason || String(p.season).trim() === season.trim();
            });
        }
        if (priceMin !== undefined || priceMax !== undefined) {
            matchedProducts = matchedProducts.filter((p) => {
                if (priceMin !== undefined && p.precio < priceMin) return false;
                if (priceMax !== undefined && p.precio > priceMax) return false;
                return true;
            });
        }

        applyProductSort(matchedProducts, sortBy, topSellerIds, true);

        const result = {
            data: matchedProducts.slice((page - 1) * limit, page * limit),
            count: matchedProducts.length,
            searchMeta: searchOutput.meta,
        };

        if (isClient) paginatedCache.set(cacheKey, { data: result, timestamp: now });
        return result;
    }

    const hasPriceFilter = priceMin !== undefined || priceMax !== undefined;

    // B) Navegación Normal del Catálogo ("Sort-In-Memory" V2)
    const [genderFilterIds, versionFilterIds, sizeFilterIds, lowestPrices, leagueProductIds] = await Promise.all(
        [
            gender ? resolveProductIdsByGender(gender) : Promise.resolve(null),
            version ? resolveProductIdsByVersion(version) : Promise.resolve(null),
            size ? resolveProductIdsBySizeLabel(size) : Promise.resolve(null),
            hasPriceFilter ? getLowestPrices(null, categoryId) : Promise.resolve(null),
            leagueId
                ? supabase
                      .from('product_leagues')
                      .select('product_id')
                      .eq('league_id', leagueId)
                      .then((r) =>
                          (r.data || [])
                              .map((pl: { product_id: string }) => pl.product_id)
                              .filter(Boolean)
                      )
                : Promise.resolve([] as string[]),
        ]
    );

    const runMetadataQuery = async (includeModelGroup: boolean) => {
        const selectStr = includeModelGroup
            ? 'id, name, slug, image_url, team_id, brand_id, season, gender, model_group, color_name, color_hex, teams ( name ), brands ( name ), product_leagues ( league_id )'
            : 'id, name, slug, image_url, team_id, brand_id, season, gender, teams ( name ), brands ( name ), product_leagues ( league_id )';

        let q = supabase.from('products').select(selectStr).eq('active', true).is('deleted_at', null);
        if (categoryId) q = q.eq('category_id', categoryId);
        if (resolvedTeamIds.length === 1) q = q.eq('team_id', resolvedTeamIds[0]);
        else if (resolvedTeamIds.length > 1) q = q.in('team_id', resolvedTeamIds);
        if (resolvedBrandId) q = q.eq('brand_id', resolvedBrandId);
        if (leagueId) {
            if (leagueProductIds.length > 0) {
                q = q.or(`league_id.eq.${leagueId},id.in.(${leagueProductIds.join(',')})`);
            } else {
                q = q.eq('league_id', leagueId);
            }
        }
        return q;
    };

    let supportsModelGroupCols = true;
    let { data: allMetadata, error: metaError } = await runMetadataQuery(true);

    if (metaError) {
        supportsModelGroupCols = false;
        const retry = await runMetadataQuery(false);
        allMetadata = retry.data;
        metaError = retry.error;
    }

    if (metaError) {
        console.error('Error fetching metadata for sort:', metaError);
        throw metaError;
    }

    const siblingsByGroup = new Map<string, SiblingColorSummary[]>();
    if (supportsModelGroupCols && allMetadata) {
        for (const rawItem of allMetadata as unknown as MetadataSortRow[]) {
            const mg = rawItem.model_group?.trim();
            if (!mg) continue;
            const list = siblingsByGroup.get(mg) || [];
            list.push({
                id: rawItem.id,
                slug: rawItem.slug || undefined,
                name: rawItem.name || '',
                image_url: rawItem.image_url || '',
                color_name: rawItem.color_name ?? null,
                color_hex: rawItem.color_hex ?? null,
            });
            siblingsByGroup.set(mg, list);
        }
    }

    let filteredMetadata = (allMetadata || []) as unknown as MetadataSortRow[];
    if (gender) {
        const targetG = gender.toLowerCase();
        filteredMetadata = filteredMetadata.filter((item) => {
            const itemGender = typeof item.gender === 'string' ? item.gender.toLowerCase() : '';
            if (itemGender === targetG) return true;
            return genderFilterIds ? genderFilterIds.has(item.id) : false;
        });
    }
    if (sizeFilterIds) {
        filteredMetadata = filteredMetadata.filter((item) => sizeFilterIds.has(item.id));
    }
    if (versionFilterIds) {
        filteredMetadata = filteredMetadata.filter((item) => versionFilterIds.has(item.id));
    }
    if (season) {
        const targetSeason = season.trim().toLowerCase().replace(/[\/\-_]/g, '');
        filteredMetadata = filteredMetadata.filter((item) => {
            if (!item.season) return false;
            const itemSeason = String(item.season).trim().toLowerCase().replace(/[\/\-_]/g, '');
            return itemSeason === targetSeason || String(item.season).trim() === season.trim();
        });
    }

    // Antes de paginar: filtrar después solo revisaría la página que se está viendo
    if (lowestPrices) {
        const inRange = new Set(
            lowestPrices
                .filter(({ price }) => price >= (priceMin ?? 0) && price <= (priceMax ?? Infinity))
                .map(({ id }) => id)
        );
        filteredMetadata = filteredMetadata.filter((item) => inRange.has(item.id));
    }

    const needsPostSort = ['price_asc', 'price_desc', 'newest', 'top_sellers'].includes(sortBy);

    // "Relevancia" usa el orden del servidor; lo que no esté en él va al final, alfabético
    const rank = new Map(sortBy === 'relevance' ? rankedIds.map((id, index) => [id, index]) : []);
    const rankOf = (id: string) => rank.get(id) ?? rank.size;

    const sortedMetadata = needsPostSort
        ? filteredMetadata
        : filteredMetadata.sort((a, b) => {
              const rankCompare = rankOf(a.id) - rankOf(b.id);
              if (rankCompare !== 0) return rankCompare;

              const teamsA = Array.isArray(a.teams) ? a.teams[0] : a.teams;
              const teamsB = Array.isArray(b.teams) ? b.teams[0] : b.teams;
              const brandsA = Array.isArray(a.brands) ? a.brands[0] : a.brands;
              const brandsB = Array.isArray(b.brands) ? b.brands[0] : b.brands;
              const groupA = (teamsA?.name || brandsA?.name || 'zzz').toLowerCase().trim();
              const groupB = (teamsB?.name || brandsB?.name || 'zzz').toLowerCase().trim();

              const groupCompare = groupA.localeCompare(groupB);
              if (groupCompare !== 0) return groupCompare;

              const seasonCompare = compareSeasonsNewestFirst(a.season, b.season);
              if (seasonCompare !== 0) return seasonCompare;

              return (a.name || '').toLowerCase().trim().localeCompare((b.name || '').toLowerCase().trim());
          });

    const totalCount = sortedMetadata.length;
    const fetchIds = needsPostSort
        ? sortedMetadata.map((item) => item.id)
        : sortedMetadata.slice((page - 1) * limit, page * limit).map((item) => item.id);

    if (fetchIds.length === 0) {
        return { data: [], count: totalCount };
    }

    const allProducts: SupabaseRawProduct[] = [];
    const batchSize = 200;
    for (let i = 0; i < fetchIds.length; i += batchSize) {
        const batchIds = fetchIds.slice(i, i + batchSize);
        const { data: productsData, error: productsError } = await supabase
            .from('products')
            .select(
                supportsModelGroupCols
                    ? `
                        id, name, slug, description, image_url, featured, allows_customization, gender,
                        model_group, color_name, color_hex,
                        category_id, league_id, team_id, brand_id, trending_until, season,
                        teams ( name, logo_url ),
                        brands ( name, slug, logo_url ),
                        product_variants ( id, version, price, active, original_price, active_original_price ),
                        product_leagues ( league_id )
                    `
                    : `
                        id, name, slug, description, image_url, featured, allows_customization, gender,
                        category_id, league_id, team_id, brand_id, trending_until, season,
                        teams ( name, logo_url ),
                        brands ( name, slug, logo_url ),
                        product_variants ( id, version, price, active, original_price, active_original_price ),
                        product_leagues ( league_id )
                    `
            )
            .in('id', batchIds)
            .eq('active', true)
            .is('deleted_at', null);

        if (productsError) throw productsError;
        if (productsData) allProducts.push(...(productsData as unknown as SupabaseRawProduct[]));
    }

    const adaptedProducts = allProducts.map((raw) => {
        const prod = adaptSupabaseProductToProduct(raw);
        if (prod.model_group) {
            const sibs = siblingsByGroup.get(prod.model_group.trim());
            if (sibs && sibs.length > 1) {
                prod.sibling_colors = sibs;
            }
        }
        return prod;
    });

    if (needsPostSort) {
        applyProductSort(adaptedProducts, sortBy, topSellerIds);
    } else {
        const orderMap = new Map<string, number>(fetchIds.map((id, idx) => [id, idx]));
        adaptedProducts.sort(
            (a, b) => (orderMap.get(a.id) ?? 999) - (orderMap.get(b.id) ?? 999)
        );
    }

    const finalSortedData = needsPostSort
        ? adaptedProducts.slice((page - 1) * limit, page * limit)
        : adaptedProducts;

    const result = {
        data: finalSortedData,
        count: totalCount,
    };

    if (isClient) {
        paginatedCache.set(cacheKey, { data: result, timestamp: now });
    }
    if (paginatedCache.size > 100) {
        const firstKey = paginatedCache.keys().next().value;
        if (firstKey) paginatedCache.delete(firstKey);
    }

    return result;
}
