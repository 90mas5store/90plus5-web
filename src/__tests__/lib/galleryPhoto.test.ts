import { describe, expect, it } from 'vitest';
import { backdropFromCorners } from '@/lib/images/edgeColor';
import { fitInside } from '@/lib/images/fit';

describe('fitInside', () => {
    it('muestra completa una foto más alta que el marco, con margen a los lados', () => {
        expect(fitInside({ width: 1000, height: 1250 }, { width: 700, height: 600 })).toEqual({
            width: 480, height: 600, offsetX: 110, offsetY: 0,
        });
    });

    it('nunca se sale del marco', () => {
        for (const image of [{ width: 300, height: 900 }, { width: 1600, height: 400 }, { width: 50, height: 50 }]) {
            const fitted = fitInside(image, { width: 460, height: 483 });
            expect(fitted.width).toBeLessThanOrEqual(460.001);
            expect(fitted.height).toBeLessThanOrEqual(483.001);
        }
    });
});

describe('backdropFromCorners', () => {
    const white = [255, 255, 255, 255] as const;

    it('continúa un fondo liso aunque tenga ruido', () => {
        expect(backdropFromCorners([white, [251, 251, 251, 255], white, [251, 251, 251, 255]])).toBe('rgb(253 253 253)');
    });

    it('no pinta nada si la foto es transparente o el fondo no es parejo', () => {
        expect(backdropFromCorners([white, white, white, [255, 255, 255, 0]])).toBeNull();
        expect(backdropFromCorners([white, white, white, [20, 40, 90, 255]])).toBeNull();
        expect(backdropFromCorners([])).toBeNull();
    });
});
