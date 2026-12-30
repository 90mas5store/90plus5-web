import { describe, expect, it } from 'vitest';
import { filterLabel, filterOptions, priceOptions, toFilterRow } from '@/lib/catalog/filterOptions';
import { activeFilterKeys, DEFAULT_FILTERS, filtersFromUrl, filtersToUrl, withoutFilters } from '@/lib/catalog/filters';
import { COLOR_FAMILIES, colorFamiliesOf } from '@/lib/catalog/productColor';
import { kitTypesOf } from '@/lib/products/kitNames';
import { buildCatalogHref, resolveCatalogUrl } from '@/lib/seo/catalogRoutes';

const product = (name: string, color_name: string | null, season: string, gender: string, versions: string[], price = 900) =>
    toFilterRow({ name, color_name, season, gender, product_variants: versions.map((version) => ({ version, price, active: true })) });

const ROWS = [
    product('Local', 'Rojo', '2026/27', 'man', ['Fan', 'Player']),
    product('Visita | Manga Larga', 'Blanco / Negro', '2025/26', 'man', ['Fan'], 1200),
    product('Local | Femenina', 'Roja', '2006', 'woman', ['Estandar']),
];
const options = (key: Parameters<typeof filterOptions>[0], filters = {}) => filterOptions(key, ROWS, { ...DEFAULT_FILTERS, ...filters });
const values = (list: { value: string }[]) => list.map(({ value }) => value);

describe('color de un producto', () => {
    it('reúne las formas de escribir un mismo color', () => {
        expect(colorFamiliesOf('Roja')).toEqual(['rojo']);
        expect(colorFamiliesOf('Amarillo / Dorado')).toEqual(['amarillo-dorado']);
        expect(colorFamiliesOf('Azul marino')).toEqual(['azul']);
        expect(colorFamiliesOf(null)).toEqual([]);
    });

    it('una camisa de dos colores sale en los dos', () => {
        expect(colorFamiliesOf('Blanco / Negro')).toEqual(['blanco', 'negro']);
        expect(values(COLOR_FAMILIES)).not.toContain('blanco-negro');
    });
});

it('reconoce la equipación por el nombre', () => {
    expect(kitTypesOf('Visitante 2026')).toEqual(['visita']);
    expect(kitTypesOf('Edición Especial | Pantera Negra')).toEqual(['edicion-especial']);
    expect(kitTypesOf('Samba OG | Femenino')).toEqual([]);
});

describe('opciones de los filtros', () => {
    it('solo ofrece lo que existe', () => {
        expect(values(options('color'))).toEqual(['blanco', 'negro', 'rojo']);
        expect(values(options('gender'))).toEqual(['man', 'woman']);
        expect(values(options('version'))).toEqual(['jugador', 'aficionado']);
        expect(values(options('season'))).toEqual(['2026/27', '2025/26', '2006']);
    });

    it('atenúa lo que no daría nada con los demás filtros, sin contar el propio', () => {
        const kits = options('kit', { color: 'rojo', kit: 'local' });
        expect(kits.map(({ value, disabled }) => [value, disabled])).toEqual([['local', false], ['visita', true]]);
        const prices = priceOptions(['0-1000', '1001-99999'], ROWS, { ...DEFAULT_FILTERS, color: 'rojo' });
        expect(prices.map(({ disabled }) => disabled)).toEqual([false, true]);
    });

    it('con una sola opción no hay nada que elegir, salvo quitar la elegida', () => {
        const women = ROWS.slice(2);
        expect(filterOptions('gender', women, DEFAULT_FILTERS)).toEqual([]);
        expect(values(filterOptions('gender', women, { ...DEFAULT_FILTERS, gender: 'woman' }))).toEqual(['woman']);
    });

    it('no oculta los precios si los datos no llegaron', () => {
        expect(priceOptions(['0-1000'], [], DEFAULT_FILTERS)[0].disabled).toBe(false);
    });
});

describe('filtros en la URL', () => {
    it('van y vuelven sin perderse', () => {
        const filters = { ...DEFAULT_FILTERS, color: 'rojo', kit: 'local', version: 'jugador', season: '2026/27', sortBy: 'price_asc' as const };
        const href = buildCatalogHref({ equipo: 'arsenal', ...filtersToUrl(filters) });
        expect(href).toBe('/camisetas/arsenal?color=rojo&equipacion=local&version=jugador&temporada=2026%2F27&orden=price_asc');
        const { pathname, searchParams } = new URL(href, 'https://tienda.test');
        expect(filtersFromUrl(resolveCatalogUrl(pathname, searchParams))).toEqual(filters);
    });

    it('entiende los enlaces viejos de versión', () => {
        expect(filtersFromUrl({ version: 'player' }).version).toBe('jugador');
        expect(filterLabel('version', 'aficionado')).toBe('Versión Aficionado');
    });

    it('restablecer quita los filtros y conserva el orden', () => {
        const filters = withoutFilters({ ...DEFAULT_FILTERS, color: 'rojo', sortBy: 'newest' });
        expect(activeFilterKeys(filters)).toEqual([]);
        expect(filters.sortBy).toBe('newest');
    });
});
