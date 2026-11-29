import { describe, it, expect } from 'vitest';
import {
    isShoeProduct,
    convertShoeSizeLabel,
    recommendShoeSizeByCm,
    sortStorefrontSizes,
} from '@/lib/utils/shoeSizes';

describe('shoeSizes utility', () => {
    it('detects shoe products by category or numeric half-sizes', () => {
        expect(isShoeProduct({ categoryName: 'Tenis' })).toBe(true);
        expect(isShoeProduct({ categorySlug: 'tenis' })).toBe(true);
        expect(
            isShoeProduct({
                categoryName: 'General',
                availableSizes: ['7', '7.5', '8', '8.5', '9', '9.5', '10'],
            })
        ).toBe(true);
        expect(
            isShoeProduct({
                categoryName: 'Fútbol',
                availableSizes: ['S', 'M', 'L', 'XL'],
            })
        ).toBe(false);
    });

    it('converts canonical US shoe sizes to US and EU accurately', () => {
        const usMode = convertShoeSizeLabel('9.5', 'US', 'man', 'Nike');
        expect(usMode.isShoeNumeric).toBe(true);
        expect(usMode.primaryLabel).toBe('9.5');
        expect(usMode.secondaryLabel).toBe('EU 43');

        const euMode = convertShoeSizeLabel('9.5', 'EU', 'man', 'Nike');
        expect(euMode.primaryLabel).toBe('43');
        expect(euMode.secondaryLabel).toBe('US 9.5');
    });

    it('handles Adidas EU half-step nuance cleanly', () => {
        const adidasEu = convertShoeSizeLabel('9.5', 'EU', 'man', 'Adidas');
        expect(adidasEu.primaryLabel).toBe('43.5');
        expect(adidasEu.usLabel).toBe('9.5');
    });

    it('converts EU input labels back to US', () => {
        const fromEu = convertShoeSizeLabel('42', 'US', 'man', 'Nike');
        expect(fromEu.usLabel).toBe('8.5');
        expect(fromEu.euLabel).toBe('42');
    });

    it('recommends accurate US and EU sizes from foot length in cm', () => {
        const rec = recommendShoeSizeByCm({
            footLengthCm: 27.0,
            audienceGender: 'man',
            brandName: 'Nike',
            fitPreference: 'normal',
            availableSizes: ['8.5', '9', '9.5', '10'],
        });
        expect(rec.recommendedUs).toBe('9.5');
        expect(rec.recommendedEu).toBe('43');
        expect(rec.recommendedCanonical).toBe('9.5');
    });

    it('sorts shoe sizes numerically even when sort_order is identical', () => {
        const unsorted = [
            { label: '10.5', sort_order: 99 },
            { label: '7.5', sort_order: 99 },
            { label: '11', sort_order: 99 },
            { label: '8', sort_order: 99 },
            { label: '7', sort_order: 99 },
        ];
        const sorted = sortStorefrontSizes(unsorted).map((s) => s.label);
        expect(sorted).toEqual(['7', '7.5', '8', '10.5', '11']);
    });
});
