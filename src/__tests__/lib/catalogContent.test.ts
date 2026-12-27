import { describe, expect, it } from 'vitest';
import { rankProducts, type RankableProduct } from '@/lib/config/catalogRanking';
import { buildProductDetails, INITIAL_PRODUCT_DETAILS } from '@/lib/config/productDetails';
import { buildHowItWorks } from '@/lib/config/howItWorks';
import { INITIAL_ORDER_POLICY } from '@/lib/config/orderPolicy';
import { findForbiddenClaim, kitSearchAliases, suggestProductName } from '@/lib/products/kitNames';

const product = (id: string, team_id: string | null, season = ''): RankableProduct => ({
    id, slug: id, team_id, season, created_at: null,
});
const rank = (products: RankableProduct[], sales: [string, number][] = [], views: [string, number][] = [], teams: string[] = []) =>
    rankProducts(products, { sales: new Map(sales), views: new Map(views), priorityTeamIds: new Set(teams) });

describe('orden del catálogo', () => {
    it('sube ventas, luego vistas y equipos prioritarios', () => {
        const list = [product('nada', 'a'), product('local', 'b'), product('visto', 'c'), product('vendido', 'd')];
        expect(rank(list, [['vendido', 5]], [['visto', 9]], ['b'])).toEqual(['vendido', 'visto', 'local', 'nada']);
    });

    it('no repite equipo seguido mientras haya otros, y no pierde productos', () => {
        const list = [product('a1', 'a'), product('a2', 'a'), product('a3', 'a'), product('b1', 'b'), product('c1', 'c')];
        const result = rank(list, [['a1', 9], ['a2', 8], ['a3', 7]]);
        expect(result).toEqual(['a1', 'b1', 'c1', 'a2', 'a3']);
        expect(rank([], [], [])).toEqual([]);
    });

    it('sin señales pone primero la temporada más nueva', () => {
        expect(rank([product('vieja', 'a', '2001/02'), product('nueva', 'b', '2003/04')])).toEqual(['nueva', 'vieja']);
    });
});

describe('nombres de equipaciones', () => {
    it.each([
        ['1ra Equipación', null, 'Local'],
        ['3da Equipacion - Femenina', null, 'Alternativa - Femenina'],
        ['Tercera equipación', null, 'Alternativa'],
        ['Visitante - Femenino', null, 'Visita - Femenina'],
        ['1ra Equipación 2001', '2001', 'Local'],
        ['Local', '2001', null],
        ['Edición Especial | Aniversario', null, null],
    ])('%s → %s', (name, season, expected) => {
        expect(suggestProductName(name, { season, isShoe: false })).toBe(expected);
    });

    it('no toca los tenis y conserva las búsquedas anteriores', () => {
        expect(suggestProductName('Modelo | Femenino', { isShoe: true })).toBeNull();
        expect(kitSearchAliases('Local')).toEqual(kitSearchAliases('1ra Equipación'));
        expect(kitSearchAliases('Gorra')).toEqual([]);
    });

    it('avisa de afirmaciones que la tienda no puede hacer', () => {
        expect(findForbiddenClaim('Camisa oficial del club')).toBe('oficial');
        expect(findForbiddenClaim('Tela ligera')).toBeNull();
    });
});

describe('detalles de la ficha', () => {
    const labels = (change: object) =>
        buildProductDetails(
            {
                name: 'Local',
                allows_customization: true,
                categories: { name: 'Futbol' },
                variants: [{ version: 'Player', active: true }, { version: 'Fan', active: false }],
                ...change,
            },
            INITIAL_PRODUCT_DETAILS
        ).map((d) => d.label);

    it('muestra solo lo que el producto tiene', () => {
        expect(labels({})).toEqual(['Versión Jugador', 'Nombre y número', 'Cuidado']);
        expect(labels({ name: 'Gorra', allows_customization: false, variants: null })).toEqual([]);
        expect(labels({ name: 'Modelo', categories: { name: 'Tenis' }, variants: null })).toEqual(['Talla']);
    });
});

it('cómo funciona usa las reglas del admin', () => {
    const text = JSON.stringify(buildHowItWorks({ ...INITIAL_ORDER_POLICY, depositPercent: 40, cutoffDays: [7, 21] }));
    expect(text).toContain('Pagá el 40%');
    expect(text).toContain('7 y 21');
    expect(text).toContain('60% restante');
});
