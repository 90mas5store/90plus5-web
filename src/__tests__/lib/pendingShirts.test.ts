import { describe, expect, it } from 'vitest';
import {
    buildPendingShirts, groupByModel, groupByOrder, previewArrival, receivedTotals, searchShirts, type PendingOrderRow,
} from '@/lib/orders/pendingShirts';
import { buildFactoryRows, FACTORY_COLUMNS } from '@/lib/orders/factorySheet';

type Item = NonNullable<PendingOrderRow['order_items']>[number];
const NOW = new Date('2026-06-10T12:00:00Z');

const item = (id: string, over: Partial<Item> = {}): Item => ({
    id, quantity: 1, received_quantity: 0, item_label: null, personalization_type: 'none', custom_name: null, custom_number: null,
    products: { id: 'p1', name: 'Local', season: 'S1', image_url: null, teams: { name: 'Equipo A' } },
    product_variants: { version: 'Player' }, sizes: { label: 'M', sort_order: 2 }, patches: null, players: null, ...over,
});
const order = (id: string, status: string, items: Item[], over: Partial<PendingOrderRow> = {}): PendingOrderRow => ({
    id, status, created_at: '2026-06-01T12:00:00Z', customer_name: `Cliente ${id}`, total_amount: 1000,
    payments: [{ amount: 400, status: 'verified' }, { amount: 100, status: 'pending' }], order_items: items, ...over,
});
const build = (...orders: PendingOrderRow[]) => buildPendingShirts(orders, NOW);

describe('dónde está cada camisa', () => {
    it('según el estado del pedido', () => {
        const places = (status: string) => build(order('a', status, [item('i')]))[0].place;
        expect(places('deposit_paid')).toBe('pedir');
        expect(places('processing')).toBe('llegar');
        expect(places('shipped_to_hn')).toBe('llegar');
        expect(places('ready_for_delivery')).toBe('mano');
        expect(places('pending_second_payment')).toBe('mano');
    });

    it('una entrega parcial deja unas en mano y otras por llegar', () => {
        const shirts = build(order('a', 'in_transit', [item('i', { quantity: 3, received_quantity: 1 }), item('j')]));
        expect(shirts.map((s) => s.place)).toEqual(['mano', 'llegar', 'llegar', 'llegar']);
        expect(shirts[0].waitingOthers).toBe(true);
    });

    it('lleva los datos para reconocerla y solo cuenta pagos verificados', () => {
        const [shirt] = build(order('abcdef1234', 'in_transit', [
            item('i', { personalization_type: 'custom', custom_name: 'ANA', custom_number: 7, patches: { name: 'Liga' } }),
        ]));
        expect(shirt).toMatchObject({ orderRef: 'ABCDEF12', version: 'Jugador', printName: 'ANA', printNumber: '7', patch: 'Liga', balance: 600, days: 9 });
    });

    it('sin producto en catálogo usa el nombre escrito a mano', () => {
        const [shirt] = build(order('a', 'in_transit', [item('i', { products: null, product_variants: null, sizes: null, item_label: 'Buzo negro' })]));
        expect(shirt).toMatchObject({ model: 'Buzo negro', team: '', size: '', version: '' });
    });
});

describe('agrupar y buscar', () => {
    const shirts = build(
        order('a', 'in_transit', [item('i', { sizes: { label: 'XL', sort_order: 4 } }), item('j', { product_variants: { version: 'Fan' } })]),
        order('b', 'in_transit', [item('k', { sizes: { label: 'S', sort_order: 1 } })], { customer_name: 'José Núñez' }),
    );

    it('junta el mismo modelo y versión de varios clientes, por talla', () => {
        const groups = groupByModel(shirts);
        expect(groups).toHaveLength(2);
        expect(groups.find((g) => g.shirts.length === 2)?.shirts.map((s) => s.size)).toEqual(['S', 'XL']);
    });

    it('busca sin tildes y por varias palabras', () => {
        expect(searchShirts(shirts, 'jose nunez')).toHaveLength(1);
        expect(searchShirts(shirts, 'equipo xl')).toHaveLength(1);
        expect(searchShirts(shirts, '#B')).toHaveLength(1);
        expect(searchShirts(shirts, '  ')).toHaveLength(3);
    });

    it('muestra primero los pedidos que ya se pueden entregar', () => {
        const list = build(
            order('espera', 'in_transit', [item('i', { received_quantity: 1 }), item('j')], { created_at: '2026-01-01T00:00:00Z' }),
            order('listo', 'ready_for_delivery', [item('k')]),
        ).filter((s) => s.place === 'mano');
        expect(groupByOrder(list).map((g) => g.key)).toEqual(['listo', 'espera']);
    });
});

describe('marcar llegadas', () => {
    const shirts = build(
        order('a', 'in_transit', [item('i', { quantity: 3, received_quantity: 1 })], { customer_name: 'Ana' }),
        order('b', 'processing', [item('j'), item('k')], { customer_name: 'Beto' }),
    );
    const pick = (...ids: string[]) => shirts.filter((s) => s.place === 'llegar' && ids.includes(s.itemId));

    it('manda el total recibido, no el incremento', () => {
        expect(receivedTotals(pick('i'))).toEqual([{ id: 'i', received: 3 }]);
        expect(receivedTotals(pick('i').slice(0, 1))).toEqual([{ id: 'i', received: 2 }]);
    });

    it('avisa qué pedidos se completan y cuáles siguen esperando', () => {
        expect(previewArrival(shirts, pick('i', 'j'))).toEqual({ complete: ['Ana'], waiting: 1 });
        expect(previewArrival(shirts, pick('j', 'k'))).toEqual({ complete: ['Beto'], waiting: 0 });
    });
});

describe('lista de fábrica', () => {
    it('una fila por artículo con su cantidad y sin datos del cliente', () => {
        const rows = buildFactoryRows(build(order('abcdef1234', 'deposit_paid', [item('i', { quantity: 2 })], { customer_name: 'Ana Secreta' })));
        expect(rows).toHaveLength(1);
        expect(rows[0]).toHaveLength(FACTORY_COLUMNS.length);
        expect(rows[0]).toEqual(['Equipo A', 'Local', 'S1', 'Jugador', 'M', 2, 'Sin parches', '', '', '#ABCDEF12', '2026-06-01']);
        expect(JSON.stringify(rows)).not.toContain('Secreta');
    });
});
