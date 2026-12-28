import { describe, expect, it, vi } from 'vitest';
import { readAllRows } from '@/lib/supabase/readAllRows';

const table = (size: number) =>
    vi.fn(async (from: number, to: number) => ({
        data: Array.from({ length: Math.max(0, Math.min(size, to + 1, from + 1000) - from) }, (_, i) => from + i),
        error: null,
    }));

describe('lectura por páginas', () => {
    it.each([0, 999, 1000, 5999, 6000, 6001, 13_250])('trae las %i filas, en orden y sin repetir', async (size) => {
        expect(await readAllRows<number>(table(size))).toEqual(Array.from({ length: size }, (_, i) => i));
    });

    it('corta en el máximo pedido', async () => {
        const page = table(50_000);
        expect(await readAllRows<number>(page, 7000)).toHaveLength(7000);
        expect(page).toHaveBeenCalledTimes(12);
    });

    it('conserva el código del error de la base', async () => {
        await expect(readAllRows(async () => ({ data: null, error: { message: 'no existe', code: 'PGRST205' } }))).rejects.toMatchObject({ code: 'PGRST205' });
    });
});
