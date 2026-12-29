import { describe, expect, it } from 'vitest';
import { comparisonLabel, comparisonPeriod, currentPeriod, isValidPeriod, periodLabel, shiftPeriod } from '@/lib/accounting/period';
import { expenseSummary, toProducts, toTotals } from '@/lib/accounting/report';
import { deliveryRateOn, isSale, toBanks, toDebts, toSale } from '@/lib/accounting/sales';
import { salesToCsv } from '@/lib/accounting/csv';
import type { SaleRow } from '@/lib/accounting/types';
import { INITIAL_DELIVERY_COSTS } from '@/lib/config/accounting';

const TODAY = '2026-03-15';
const row = (extra: Partial<SaleRow> = {}): SaleRow => ({
    id: 'aaaaaaaa-0000-4000-8000-000000000001',
    created_at: '2026-03-10T18:00:00Z',
    status: 'completed',
    total_amount: 1040,
    subtotal: 1000,
    discount_amount: 100,
    customer_name: 'Cliente Uno',
    sales_channel: 'web',
    shipping_department: 'Cortés',
    order_items: [{ product_id: 'p1', quantity: 1, unit_price: 1000, unit_cost: 600, product_variants: null, products: { name: 'Local', teams: { name: 'Equipo' } } }],
    payments: [
        { amount: 500, method: null, notes: 'Banco: Banpaís | Ref: 1', status: 'verified' },
        { amount: 300, method: null, notes: 'Banco: BAC', status: 'pending' },
    ],
    ...extra,
});
const sale = (extra?: Partial<SaleRow>, rates = INITIAL_DELIVERY_COSTS) => toSale(row(extra), rates);

describe('períodos de Contabilidad', () => {
    it('el mes va de su primer a su último día y se corre completo, también entre años', () => {
        const month = currentPeriod('month', '2026-01-31');
        expect(month).toEqual({ unit: 'month', start: '2026-01-01', end: '2026-01-31' });
        expect(shiftPeriod(month, 1)).toMatchObject({ start: '2026-02-01', end: '2026-02-28' });
        expect(shiftPeriod(month, -1)).toMatchObject({ start: '2025-12-01', end: '2025-12-31' });
    });

    it('a mitad de mes compara contra los mismos días del mes anterior', () => {
        const month = currentPeriod('month', TODAY);
        expect(comparisonPeriod(month, TODAY)).toMatchObject({ start: '2026-02-01', end: '2026-02-15' });
        expect(comparisonLabel(month, TODAY)).toBe('el mes anterior a esta altura');
        // Ya terminado, contra el mes entero; y nunca se pasa del final de un mes más corto
        expect(comparisonPeriod(shiftPeriod(month, -1), TODAY)).toMatchObject({ start: '2026-01-01', end: '2026-01-31' });
        expect(comparisonPeriod(month, '2026-03-30')).toMatchObject({ end: '2026-02-28' });
    });

    it('corre semanas y fechas elegidas por su misma cantidad de días', () => {
        expect(shiftPeriod(currentPeriod('week', TODAY), -1)).toMatchObject({ start: '2026-03-02', end: '2026-03-08' });
        expect(shiftPeriod({ unit: 'custom', start: '2026-03-01', end: '2026-03-10' }, -1)).toMatchObject({ start: '2026-02-19', end: '2026-02-28' });
    });

    it('nombra el período y rechaza fechas que no existen', () => {
        expect(periodLabel(currentPeriod('month', TODAY), TODAY)).toBe('Este mes');
        expect(periodLabel(shiftPeriod(currentPeriod('month', TODAY), -1), TODAY)).toMatch(/^Febrero de 2026$/);
        expect(isValidPeriod({ start: '2026-02-30', end: '2026-03-01' })).toBe(false);
        expect(isValidPeriod({ start: '2026-03-02', end: '2026-03-01' })).toBe(false);
        expect(isValidPeriod({ start: '', end: '' })).toBe(false);
    });
});

describe('cuentas de una venta', () => {
    it('resta descuento, camisa y entrega; el pago sin verificar no cuenta como cobrado', () => {
        expect(sale()).toMatchObject({ sold: 1140, shippingCharged: 140, discount: 100, shirtsCost: 600, deliveryCost: 120, profit: 320, collected: 500 });
    });

    it('usa el día de Honduras: las ventas de la noche no pasan al día siguiente', () => {
        expect(sale({ created_at: '2026-03-11T04:30:00Z' }).date).toBe('2026-03-10');
    });

    it('la entrega sin cobro cuesta lo configurado y en persona no cuesta nada', () => {
        const rates = [...INITIAL_DELIVERY_COSTS, { from: '2026-03-05', charged: 130, free: 40 }];
        const free = { total_amount: 900 };
        expect(sale(free).deliveryCost).toBe(0);
        expect(sale(free, rates).deliveryCost).toBe(40);
        expect(sale({ ...free, shipping_department: null }, rates).deliveryCost).toBe(0);
        // Un cambio de costo no mueve lo que ya pasó
        expect(sale({ created_at: '2026-03-04T18:00:00Z' }, rates).deliveryCost).toBe(120);
        expect(deliveryRateOn('2026-03-05', rates).charged).toBe(130);
    });

    it('no cuentan los cancelados ni los que no han confirmado el anticipo', () => {
        expect(['Cancelled', 'cancelled', 'pending_payment_50'].map(isSale)).toEqual([false, false, false]);
        expect(isSale('completed')).toBe(true);
    });

    it('la ganancia es lo que queda de restar todos los renglones que se muestran', () => {
        const missing = sale({ id: 'b', order_items: [{ quantity: 1, unit_price: 1000, unit_cost: null, item_label: 'Libre', product_variants: null, products: null }] });
        const expenses = [{ id: 'g', spent_on: TODAY, category: 'publicidad', amount: 50, note: null }];
        const totals = toTotals([sale(), missing], expenses);
        expect(totals.uncosted).toBe(900);
        expect(totals.profit).toBe(totals.sold - totals.discounts - totals.shirtsCost - totals.deliveryCost - totals.uncosted - totals.expenses);
        expect(expenseSummary(expenses)).toBe('Publicidad');
    });

    it('ordena camisas por lo que dejaron y deja al final las que no tienen costo', () => {
        const other = sale({ order_items: [{ product_id: 'p2', quantity: 2, unit_price: 500, unit_cost: null, product_variants: null, products: { name: 'Visita', teams: null } }] });
        const products = toProducts([other, sale(), sale()]);
        expect(products.map(({ name, units, profit }) => [name, units, profit])).toEqual([['Local', 2, 600], ['Visita', 2, null]]);
    });
});

describe('cobros', () => {
    it('debe lo que falta de los pedidos confirmados; primero los ya entregados', () => {
        const debts = toDebts([
            row({ id: 'viejo', status: 'in_transit', created_at: '2026-01-01T18:00:00Z' }),
            row({ id: 'entregado' }),
            row({ id: 'cancelado', status: 'Cancelled' }),
            row({ id: 'sin-anticipo', status: 'pending_payment_50' }),
            row({ id: 'redondeo', total_amount: 500.4 }),
        ]);
        expect(debts.map(({ orderId, owed }) => [orderId, owed])).toEqual([['entregado', 540], ['viejo', 540]]);
    });

    it('junta el mismo banco escrito de otra forma e ignora pagos sin verificar', () => {
        const pay = (notes: string, amount: number, status = 'verified') => ({ amount, method: null, notes, status });
        expect(toBanks([pay('Banco: BANPAIS', 100), pay('Banco: Banpaís', 50), pay('Banco: Banpaís | Ref: 2', 50), pay('Banco: BAC', 900, 'pending')])).toEqual([
            { name: 'Banpaís', amount: 200, payments: 3 },
        ]);
    });
});

it('el archivo para Excel no deja que un nombre corra como fórmula', () => {
    const csv = salesToCsv([sale({ customer_name: '=HYPERLINK("x")' })], []);
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
});
