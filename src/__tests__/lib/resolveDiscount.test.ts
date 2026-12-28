import { beforeEach, describe, expect, it, vi } from 'vitest';

const live = vi.hoisted(() => ({ matches: {} as Record<string, unknown> }));
vi.mock('@/lib/live-matches/getLiveMatches', () => ({ getLiveMatches: async () => live.matches }));
vi.mock('@/lib/live-matches/teamMatcher', () => ({ fetchTeamsFromSupabase: async () => [{ id: 'olimpia', name: 'Olimpia' }] }));

import { resolveDiscount } from '@/lib/orders/resolveDiscount';

let tables: Record<string, any>;
const supabase = {
    from: (table: string) => {
        const chain: any = {
            select: () => chain, eq: () => chain, limit: () => chain,
            maybeSingle: async () => tables[table],
            in: async () => tables[table],
        };
        return chain;
    },
} as any;

const products = [
    { id: 'p1', category_id: 'c', team_id: 'olimpia' },
    { id: 'p2', category_id: 'c', team_id: 'madrid' },
];
const items = [
    { product_id: 'p1', quantity: 1, unit_price: 1000 },
    { product_id: 'p2', quantity: 2, unit_price: 500 },
];
const run = (extra = {}) => resolveDiscount(supabase, { code: 'matchday', email: 'a@b.hn', items, products, forOrder: true, ...extra });

beforeEach(() => {
    tables = {
        discount_codes: { data: { id: 'dc', discount_pct: 10, max_uses: null, used_count: 0, expires_at: null }, error: null },
        discount_code_usage: { data: null, error: null },
        product_leagues: { data: [], error: null },
    };
    live.matches = { olimpia: { homeTeamId: 'olimpia', awayTeamId: null, eventTimestamp: Date.now() - 60_000 } };
});

describe('resolveDiscount', () => {
    it('MATCHDAY descuenta solo las camisetas del equipo que juega', async () => {
        expect(await run()).toMatchObject({ codeId: 'dc', amount: 100, eligibleSubtotal: 1000 });
    });

    it('un cupón normal no depende de partidos', async () => {
        live.matches = {};
        expect(await run({ code: 'OTRO' })).toMatchObject({ amount: 200 });
    });

    it('al crear el pedido avisa en vez de cobrar de más', async () => {
        live.matches = {};
        await expect(run()).rejects.toThrow(/Quitá el cupón para continuar/);
        live.matches = { x: { homeTeamId: 'otro', eventTimestamp: Date.now() - 60_000 } };
        await expect(run()).rejects.toThrow(/equipos que están jugando/);
        tables.discount_code_usage = { data: { id: 'u' }, error: null };
        await expect(run({ code: 'OTRO' })).rejects.toThrow(/Ya has utilizado/);
        tables.discount_codes = { data: null, error: { message: 'caída' } };
        await expect(run({ code: 'OTRO' })).rejects.toThrow(/consultando el cupón/);
    });

    it('sin cupón no hay descuento', async () => {
        expect(await run({ code: undefined })).toMatchObject({ codeId: null, amount: 0 });
    });
});
