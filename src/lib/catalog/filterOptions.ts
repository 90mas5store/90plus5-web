import { compareSeasonsNewestFirst } from '@/lib/api/adapters';
import { GENDER_LABELS } from '@/constants/catalogo';
import { KIT_TYPES, kitTypesOf } from '@/lib/products/kitNames';
import { VERSION_NAMES, formatVersionLabel } from '@/lib/products/versionLabel';
import { convertShoeSizeLabel } from '@/lib/utils/shoeSizes';
import { COLOR_FAMILIES, colorFamiliesOf } from './productColor';
import { parsePriceRange, priceRangeLabel } from './priceRanges';
import { FILTER_KEYS, type CatalogFilters, type FilterKey } from './filters';

/** Filtros cuyas opciones salen de los datos de cada producto. */
type ListedKey = 'color' | 'kit' | 'version' | 'gender' | 'season';

/** Lo mínimo de un producto para saber con qué filtros aparece. */
export interface FilterRow extends Record<ListedKey, string[]> {
    price: number;
}

export interface FilterOption {
    value: string;
    label: string;
    hex?: string;
    /** Con los demás filtros elegidos no quedaría ningún producto */
    disabled: boolean;
}

export interface FilterableProduct {
    name?: string | null;
    color_name?: string | null;
    season?: string | null;
    gender?: string | null;
    product_variants?: { version: string; price: number; active?: boolean | null }[] | null;
}

const VERSIONS = Object.values(VERSION_NAMES).map((label) => ({ value: label.toLowerCase(), label }));
const seasonKey = (season: string) => season.trim().toLowerCase().replace(/[/\-_]/g, '');

export const isSameSeason = (a?: string | null, b?: string | null) => Boolean(a && b && seasonKey(a) === seasonKey(b));

export function toFilterRow(product: FilterableProduct): FilterRow {
    const variants = (product.product_variants ?? []).filter((variant) => variant.active !== false);
    return {
        color: colorFamiliesOf(product.color_name),
        kit: kitTypesOf(product.name),
        version: [...new Set(variants.map(({ version }) => formatVersionLabel(version).toLowerCase()))],
        gender: product.gender ? [product.gender.toLowerCase()] : [],
        season: product.season?.trim() ? [product.season.trim()] : [],
        price: Math.min(...variants.map(({ price }) => Number(price))),
    };
}

function matches(row: FilterRow, key: FilterKey, value: string): boolean {
    if (key === 'size') return true; // Las tallas no vienen en estos datos
    if (key === 'priceRange') {
        const { min, max } = parsePriceRange(value);
        return row.price >= min && row.price <= max;
    }
    if (key === 'season') return row.season.some((season) => isSameSeason(season, value));
    return row[key].includes(value);
}

/** Productos que quedarían con los demás filtros elegidos, sin contar `except`. */
const reachableRows = (rows: FilterRow[], filters: CatalogFilters, except: FilterKey) =>
    rows.filter((row) => FILTER_KEYS.every((key) => key === except || !filters[key] || matches(row, key, filters[key])));

function catalogOf(key: ListedKey, rows: FilterRow[]): { value: string; label: string; hex?: string }[] {
    switch (key) {
        case 'color':
            return COLOR_FAMILIES;
        case 'kit':
            return KIT_TYPES;
        case 'version':
            return VERSIONS;
        case 'gender':
            return Object.entries(GENDER_LABELS).map(([value, label]) => ({ value, label }));
        case 'season':
            return [...new Set(rows.flatMap(({ season }) => season))]
                .sort(compareSeasonsNewestFirst)
                .map((season) => ({ value: season, label: season }));
    }
}

/** Opciones que existen en lo que se está viendo. Con una sola no hay nada que elegir y devuelve []. */
export function filterOptions(key: ListedKey, rows: FilterRow[], filters: CatalogFilters): FilterOption[] {
    const reachable = reachableRows(rows, filters, key);
    const options = catalogOf(key, rows)
        .filter(({ value }) => rows.some((row) => matches(row, key, value)))
        .map((option) => ({ ...option, disabled: !reachable.some((row) => matches(row, key, option.value)) }));
    return options.length > 1 || filters[key] ? options : [];
}

export function priceOptions(ranges: string[], rows: FilterRow[], filters: CatalogFilters): FilterOption[] {
    const reachable = reachableRows(rows, filters, 'priceRange');
    return ranges.map((range) => ({
        value: range,
        label: priceRangeLabel(range),
        disabled: rows.length > 0 && !reachable.some((row) => matches(row, 'priceRange', range)),
    }));
}

/** Texto de un filtro elegido, tal como lo lee el cliente. */
export function filterLabel(key: FilterKey, value: string, gender?: string | null): string {
    switch (key) {
        case 'priceRange':
            return priceRangeLabel(value);
        case 'size': {
            const size = convertShoeSizeLabel(value, 'US', gender);
            return size.isShoeNumeric ? `Talla ${size.usLabel} US (${size.euLabel} EU)` : `Talla ${value}`;
        }
        case 'version':
            return `Versión ${VERSIONS.find((version) => version.value === value)?.label ?? value}`;
        default:
            return catalogOf(key, []).find((option) => option.value === value)?.label ?? value;
    }
}
