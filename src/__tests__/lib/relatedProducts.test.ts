import { describe, expect, it } from 'vitest';
import { RELATED_LIMITS, rankRelatedProducts, type RelatedCandidate } from '@/lib/products/relatedProducts';

const futbol = { name: 'Futbol', slug: 'futbol' };
const tenis = { name: 'Tenis', slug: 'tenis' };

const make = (id: string, over: Partial<RelatedCandidate> = {}): RelatedCandidate => ({
    id,
    name: id,
    team_id: null,
    league_id: null,
    category_id: 'futbol',
    brand_id: null,
    season: null,
    gender: 'man',
    featured: false,
    categories: futbol,
    product_leagues: [],
    ...over,
});
const shirt = (id: string, team: string, league: string, over: Partial<RelatedCandidate> = {}) =>
    make(id, { team_id: team, teams: { league_id: league }, ...over });

const current = shirt('actual', 'nassr', 'saudi', { brand_id: 'adidas', season: 'S1' });

describe('rankRelatedProducts', () => {
    it('ordena equipo, luego liga y al final la marca', () => {
        const ids = rankRelatedProducts(current, [
            shirt('misma-marca', 'juve', 'serie-a', { brand_id: 'adidas', season: 'S1', featured: true }),
            shirt('misma-liga', 'hilal', 'saudi'),
            shirt('mismo-equipo-mujer', 'nassr', 'saudi', { gender: 'woman', category_id: 'femenina' }),
        ]);
        expect(ids).toEqual(['mismo-equipo-mujer', 'misma-liga', 'misma-marca']);
    });

    it('dentro del equipo prefiere la misma temporada', () => {
        const ids = rankRelatedProducts(current, [
            shirt('otra', 'nassr', 'saudi', { season: 'S0' }),
            shirt('misma', 'nassr', 'saudi', { season: 'S1' }),
        ]);
        expect(ids).toEqual(['misma', 'otra']);
    });

    it('la liga del equipo pesa más que coincidir en un torneo', () => {
        const base = shirt('base', 'madrid', 'laliga', { product_leagues: [{ league_id: 'ucl' }] });
        const ids = rankRelatedProducts(base, [
            shirt('torneo', 'bayern', 'bundesliga', { product_leagues: [{ league_id: 'ucl' }] }),
            shirt('liga', 'betis', 'laliga'),
        ]);
        expect(ids).toEqual(['liga', 'torneo']);
    });

    it('limita el mismo equipo si hay alternativas y completa si no las hay', () => {
        const team = Array.from({ length: 10 }, (_, i) => shirt(`n${i}`, 'nassr', 'saudi'));
        const others = Array.from({ length: 10 }, (_, i) => shirt(`o${i}`, `club${i}`, 'saudi'));
        const mixed = rankRelatedProducts(current, [...team, ...others]);
        expect(mixed).toHaveLength(RELATED_LIMITS.total);
        expect(mixed.filter((id) => id.startsWith('n'))).toHaveLength(RELATED_LIMITS.sameTeam);
        expect(rankRelatedProducts(current, team)).toHaveLength(RELATED_LIMITS.total);
    });

    it('no mezcla tenis con camisetas y excluye los ids indicados', () => {
        const shoe = (id: string, brand: string) => make(id, { categories: tenis, category_id: 'tenis', brand_id: brand });
        const catalog = [current, shoe('nike', 'nike'), shoe('adidas', 'adidas'), shirt('color', 'nassr', 'saudi')];
        expect(rankRelatedProducts(current, catalog, ['color'])).toEqual([]);
        expect(rankRelatedProducts(shoe('actual-tenis', 'adidas'), catalog)).toEqual(['adidas', 'nike']);
    });

    it('la temporada sola no alcanza para relacionar', () => {
        expect(rankRelatedProducts(current, [make('f1', { category_id: 'f1', season: 'S1', brand_id: 'adidas' })])).toEqual([]);
    });
});
