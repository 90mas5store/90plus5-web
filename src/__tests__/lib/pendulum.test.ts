import { describe, expect, it } from 'vitest';
import { createPendulum, softLimit, swingAll } from '@/lib/hero/pendulum';

const hang = (count: number) => Array.from({ length: count }, (_, index) => createPendulum(index));

describe('camisas colgadas', () => {
    it('se quedan quietas si nadie las mueve', () => {
        const shirts = hang(4);
        expect(swingAll(shirts, 0, 1)).toBe(false);
        expect(shirts.every(({ angle }) => angle === 0)).toBe(true);
    });

    it('tras un tirón van y vienen, y se apagan solas', () => {
        const shirts = hang(6);
        swingAll(shirts, 0.6, 1);
        const path: number[] = [];
        let frames = 0;
        while (swingAll(shirts, 0, 1) && frames < 1200) {
            path.push(shirts[0].angle);
            frames += 1;
        }
        expect(Math.max(...path)).toBeGreaterThan(1);
        expect(Math.min(...path)).toBeLessThan(-0.5);
        expect(frames).toBeLessThan(600);
    });

    it('no se mecen todas iguales', () => {
        const shirts = hang(5);
        swingAll(shirts, 0.6, 1);
        for (let i = 0; i < 40; i += 1) swingAll(shirts, 0, 1);
        expect(new Set(shirts.map(({ angle }) => angle.toFixed(2))).size).toBe(5);
    });

    it('una camisa empujada mueve a la de al lado', () => {
        const shirts = hang(3);
        shirts[0].speed = 1;
        for (let i = 0; i < 30; i += 1) swingAll(shirts, 0, 1);
        expect(Math.abs(shirts[1].angle)).toBeGreaterThan(0);
        expect(Math.abs(shirts[1].angle)).toBeLessThan(Math.abs(shirts[0].angle));
    });

    it('nunca pasa del tope', () => {
        expect(softLimit(500)).toBeLessThanOrEqual(16);
        expect(softLimit(2)).toBeCloseTo(2, 1);
    });
});
