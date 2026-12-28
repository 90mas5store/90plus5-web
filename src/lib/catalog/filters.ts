import type { SortOption } from '@/lib/api/adapters';

export type { SortOption };

/** Filtros que el cliente elige dentro del catálogo. */
export interface CatalogFilters {
    gender: string | null;
    priceRange: string | null;
    season: string | null;
    size?: string | null;
    sortBy: SortOption;
}

export const DEFAULT_FILTERS: CatalogFilters = {
    gender: null,
    priceRange: null,
    season: null,
    size: null,
    sortBy: 'relevance',
};
