import { beforeEach, describe, expect, it, vi } from 'vitest';

let code: Record<string, unknown> | null;
vi.mock('@/lib/supabase/admin', () => {
    const chain = { select: () => chain, eq: () => chain, maybeSingle: async () => ({ data: code }) };
    return { createAdminClient: () => ({ from: () => chain }) };
});

import { getActiveMatchPromo, getPlayingTeamIds } from '@/lib/matchdayPromo';
import { buildMatchShareData } from '@/lib/share';

const teams = [
    { id: 'a', name: 'Olimpia', is_matchday_active: true, matchday_opponent: 'motagua' },
    { id: 'b', name: 'Motagua' },
    { id: 'c', name: 'Otro' },
];

describe('getActiveMatchPromo', () => {
    beforeEach(() => {
        code = { code: 'MATCHDAY', discount_pct: 15, team_ids: [], max_uses: null, used_count: 0, expires_at: null };
    });

    it('incluye al equipo activo y a su rival, con el porcentaje de la base', async () => {
        expect(await getActiveMatchPromo([], teams)).toEqual({ code: 'MATCHDAY', discountPct: 15, teamIds: ['a', 'b'] });
    });

    describe("automático según los partidos", () => {
        const now = Date.parse("2026-03-10T20:00:00Z");
        const idle = [teams[1], teams[2]];
        const match = (minutesAgo: number, extra = {}) => ({
            homeTeamId: "b", awayTeamId: null, eventTimestamp: now - minutesAgo * 60_000, isUpcoming: false, isFinished: false, ...extra,
        });
        const playing = (m: ReturnType<typeof match>, forOrder = false) => [...getPlayingTeamIds([m], idle, { now, forOrder })];

        it("se enciende con el partido en vivo, sin tocar el admin", async () => {
            expect(await getActiveMatchPromo([match(30)], idle, new Date(now))).toMatchObject({ teamIds: ["b"] });
        });
        it("está apagado antes y después del partido", () => {
            expect(playing(match(-60, { isUpcoming: true }))).toEqual([]);
            expect(playing(match(125, { isFinished: true }))).toEqual([]);
        });
        it("deja terminar la compra recién acabado el partido, no horas después", () => {
            expect(playing(match(125, { isFinished: true }), true)).toEqual(["b"]);
            expect(playing(match(200, { isFinished: true }), true)).toEqual([]);
            expect(playing(match(-60, { isUpcoming: true }), true)).toEqual([]);
        });
        it("un dato viejo de ESPN no lo deja encendido", () => {
            expect(playing(match(300))).toEqual([]);
        });
        it("un partido manual marcado Final se apaga", () => {
            expect(getPlayingTeamIds([], [{ ...teams[0], matchday_period: "Final" }]).size).toBe(0);
        });
    });

    it('no hay promo sin equipos activos', async () => {
        expect(await getActiveMatchPromo([], [teams[1], teams[2]])).toBeNull();
    });

    it.each([
        ['inactivo', null],
        ['expirado', { expires_at: '2020-01-01T00:00:00Z' }],
        ['agotado', { max_uses: 5, used_count: 5 }],
        ['limitado a otro equipo', { team_ids: ['c'] }],
    ])('no hay promo con cupón %s', async (_, patch) => {
        code = patch && { ...code, ...patch };
        expect(await getActiveMatchPromo([], teams)).toBeNull();
    });

    it('compartir un partido solo menciona el cupón si hay promo', () => {
        const base = { origin: 'https://t.test', homeName: 'A', awayName: 'B', homeScore: 0, awayScore: 0, status: '' };
        expect(buildMatchShareData(base).message).not.toMatch(/código/);
        expect(buildMatchShareData({ ...base, promo: { code: 'X', discountPct: 15 } }).message).toContain('15% OFF');
    });
});
