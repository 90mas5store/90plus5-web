import { describe, expect, it } from 'vitest';
import { coverSlack, dragFocalPoint, formatFocalPoint, parseFocalPoint, zoomRatio } from '@/lib/images/focalPoint';

const photo = { width: 2000, height: 1125 };

describe('encuadre de una foto', () => {
    it('lee lo guardado y usa el centro si no entiende el valor', () => {
        expect(parseFocalPoint('72% 15%')).toEqual({ x: 72, y: 15 });
        expect(parseFocalPoint('center top')).toEqual({ x: 50, y: 50 });
        expect(parseFocalPoint(undefined)).toEqual({ x: 50, y: 50 });
        expect(formatFocalPoint({ x: 72, y: 15 })).toBe('72% 15%');
    });

    it('en el celular una foto acostada solo sobra a los lados, y en el encabezado de PC solo arriba y abajo', () => {
        const phone = coverSlack(photo, { width: 390, height: 695 });
        expect(phone.x).toBeGreaterThan(800);
        expect(phone.y).toBe(0);
        const header = coverSlack(photo, { width: 1440, height: 384 });
        expect(header).toEqual({ x: 0, y: 426 });
    });

    it('la foto sigue al dedo, sin pasarse del borde ni moverse donde no sobra', () => {
        const slack = { x: 400, y: 0 };
        expect(dragFocalPoint({ x: 50, y: 20 }, { x: -100, y: 80 }, slack)).toEqual({ x: 75, y: 20 });
        expect(dragFocalPoint({ x: 50, y: 20 }, { x: 900, y: 0 }, slack)).toEqual({ x: 0, y: 20 });
    });

    it('al acercar sobra foto en los dos sentidos', () => {
        const slack = coverSlack(photo, { width: 1440, height: 384 }, 1.5);
        expect(slack).toEqual({ x: 720, y: 831 });
    });

    it('el acercamiento nunca deja franjas vacías', () => {
        expect([undefined, 0, 60, 100, 150, 900].map(zoomRatio)).toEqual([1, 1, 1, 1, 1.5, 3]);
    });

    it('sin foto cargada no hay nada que mover', () => {
        expect(coverSlack({ width: 0, height: 0 }, { width: 390, height: 695 })).toEqual({ x: 0, y: 0 });
    });
});
