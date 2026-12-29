import { matchText } from '@/lib/admin/pagedList';
import type { CatalogView } from './catalogView';

/** Un producto en la lista del panel. */
export interface CatalogProduct {
    id: string;
    /** Su dirección en la tienda; null si todavía no tiene. */
    slug: string | null;
    name: string;
    image: string | null;
    /** El más bajo entre sus versiones a la venta. */
    price: number;
    team: string | null;
    brand: string | null;
    leagueId: string | null;
    league: string | null;
    categoryId: string | null;
    category: string | null;
    season: string | null;
    gender: string | null;
    active: boolean;
    featured: boolean;
    sortOrder: number;
    trendingUntil: string | null;
}

/** Sin `gender` guardado, el producto es para cualquiera. */
export const UNISEX = 'unisex';

export const DURATIONS_HOURS = [2, 4, 8] as const;

export const isLive = ({ trendingUntil }: Pick<CatalogProduct, 'trendingUntil'>, now = Date.now()) => !!trendingUntil && new Date(trendingUntil).getTime() > now;

export const hasFilters = ({ category, league, gender, season, status }: CatalogView) => [category, league, gender, season, status].some((value) => value !== 'all');

/** Lo que se ve con estos filtros. Los destacados van en el orden en que salen en la tienda. */
export function filterCatalog(products: CatalogProduct[], { search, category, league, gender, season, status }: CatalogView): CatalogProduct[] {
    const is = (filter: string, value: string | null) => filter === 'all' || filter === value;
    const matches = matchText(products, search, ({ name, team, brand }) => [name, team, brand]).filter(
        (product) =>
            is(category, product.categoryId) &&
            is(league, product.leagueId) &&
            is(gender, product.gender ?? UNISEX) &&
            is(season, product.season) &&
            (status === 'all' || (status === 'featured' ? product.featured : product.active === (status === 'active'))),
    );
    return status === 'featured' ? matches.sort((a, b) => a.sortOrder - b.sortOrder) : matches;
}
