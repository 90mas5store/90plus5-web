import type { SortOption } from '@/lib/api/adapters';
import type { CatalogUrlValues } from '@/lib/seo/catalogRoutes';
import { formatVersionLabel } from '@/lib/products/versionLabel';

export type { SortOption };

/** Filtros que el cliente elige dentro del catálogo. */
export interface CatalogFilters {
    color: string | null;
    kit: string | null;
    version: string | null;
    gender: string | null;
    priceRange: string | null;
    season: string | null;
    size: string | null;
    sortBy: SortOption;
}

export type FilterKey = Exclude<keyof CatalogFilters, 'sortBy'>;

/** Nombre de cada filtro en la URL. */
const URL_KEYS = {
    color: 'color',
    kit: 'equipacion',
    version: 'version',
    gender: 'genero',
    priceRange: 'precio',
    season: 'temporada',
    size: 'talla',
} as const satisfies Record<FilterKey, keyof CatalogUrlValues>;

export const FILTER_KEYS = Object.keys(URL_KEYS) as FilterKey[];

const NO_FILTERS = Object.fromEntries(FILTER_KEYS.map((key) => [key, null])) as Record<FilterKey, null>;

export const DEFAULT_FILTERS: CatalogFilters = { ...NO_FILTERS, sortBy: 'relevance' };

/** Quita los filtros y conserva el orden elegido. */
export const withoutFilters = (filters: CatalogFilters): CatalogFilters => ({ ...filters, ...NO_FILTERS });

export const activeFilterKeys = (filters: CatalogFilters): FilterKey[] => FILTER_KEYS.filter((key) => filters[key]);

export function filtersFromUrl(values: CatalogUrlValues): CatalogFilters {
    const filters: CatalogFilters = { ...DEFAULT_FILTERS };
    for (const key of FILTER_KEYS) filters[key] = values[URL_KEYS[key]] || null;
    // Los enlaces viejos usan el nombre de la base de datos (?version=player)
    if (filters.version) filters.version = formatVersionLabel(filters.version).toLowerCase();
    if (values.orden) filters.sortBy = values.orden as SortOption;
    return filters;
}

export function filtersToUrl(filters: CatalogFilters): CatalogUrlValues {
    return {
        ...Object.fromEntries(FILTER_KEYS.map((key) => [URL_KEYS[key], filters[key]])),
        orden: filters.sortBy,
    };
}

/** Texto que identifica una combinación de filtros, para comparar. */
export const filtersKey = (filters: CatalogFilters): string =>
    [...FILTER_KEYS.map((key) => filters[key] ?? ''), filters.sortBy].join('|');
