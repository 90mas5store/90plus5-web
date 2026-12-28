import { describe, expect, it } from 'vitest';
import { buildPriceRanges, priceRangeLabel } from '@/lib/catalog/priceRanges';

const repeat = (price: number, times: number) => Array<number>(times).fill(price);

describe('rangos de precio', () => {
    it('salen de los precios reales y ninguno queda vacío', () => {
        const prices = [...repeat(899, 57), ...repeat(945, 31), ...repeat(1099, 12), ...repeat(1145, 4)];
        const ranges = buildPriceRanges(prices);
        expect(ranges).toEqual(['0-900', '901-1000', '1001-99999']);
        for (const range of ranges) {
            const [min, max] = range.split('-').map(Number);
            expect(prices.some((price) => price >= min && price <= max)).toBe(true);
        }
    });

    it('no ofrece el filtro cuando todo cuesta casi lo mismo', () => {
        expect(buildPriceRanges([945, 950])).toEqual([]);
        expect(buildPriceRanges([Infinity, 0, 945])).toEqual([]);
        expect(buildPriceRanges([])).toEqual([]);
    });

    it('con dos precios ofrece dos rangos', () => {
        expect(buildPriceRanges([1199, 1299])).toEqual(['0-1200', '1201-99999']);
    });

    it('muestra números redondos', () => {
        expect(priceRangeLabel('0-900')).toMatch(/^Hasta L\s?900$/);
        expect(priceRangeLabel('901-1000')).toMatch(/^L\s?900 a L\s?1,000$/);
        expect(priceRangeLabel('1001-99999')).toMatch(/^Más de L\s?1,000$/);
    });
});
