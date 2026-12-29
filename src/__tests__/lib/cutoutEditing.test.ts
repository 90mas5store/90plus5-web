import { describe, expect, it } from 'vitest';
import { sampleBackground } from '@/lib/image/backgroundSample';
import { contractEdges, expandEdges } from '@/lib/image/cutoutEdges';
import { smartRestore } from '@/lib/image/smartRestore';

const SIZE = 9;
const RED = [200, 20, 20, 255];
const WHITE = [245, 245, 245, 255];
const EMPTY = [0, 0, 0, 0];

/** Foto de 9×9 con un cuadrado de tela de `from` a `to`. */
const photo = (from: number, to: number, outside: number[]) =>
    new Uint8ClampedArray(
        Array.from({ length: SIZE * SIZE }, (_, i) => {
            const inside = [i % SIZE, Math.floor(i / SIZE)].every((at) => at >= from && at <= to);
            return inside ? RED : outside;
        }).flat()
    );
const opaque = (data: Uint8ClampedArray) => data.filter((value, i) => i % 4 === 3 && value === 255).length;

describe('bordes de un recorte', () => {
    it('achicar quita un pixel de todo el contorno', () => {
        expect(opaque(contractEdges(photo(2, 6, EMPTY), SIZE, SIZE))).toBe(9);
    });

    it('agrandar recupera la tela de la foto original', () => {
        const original = photo(1, 7, WHITE);
        const result = expandEdges(photo(3, 5, EMPTY), original, SIZE, SIZE);
        expect(opaque(result)).toBeGreaterThan(9);
        const above = (2 * SIZE + 4) * 4;
        expect([...result.slice(above, above + 4)]).toEqual(RED);
    });
});

describe('pincel con IA', () => {
    it('devuelve la tela que falta y se salta el fondo', () => {
        const source = photo(2, 6, WHITE);
        const target = photo(4, 4, EMPTY);
        const background = sampleBackground({ data: source, width: SIZE, height: SIZE } as ImageData);
        expect(background).toMatchObject({ red: 245, green: 245, blue: 245 });

        smartRestore({ target, source, width: SIZE, height: SIZE, from: { x: 4, y: 4 }, to: { x: 4, y: 4 }, radius: 20, background });
        expect(opaque(target)).toBe(25);
    });
});
