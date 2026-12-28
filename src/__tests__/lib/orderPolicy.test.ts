import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({ result: { data: null, error: null } as { data: unknown; error: unknown } }));
vi.mock('@/lib/supabase/admin', () => {
    const chain = { select: () => chain, eq: () => chain, maybeSingle: async () => db.result, order: async () => db.result };
    return { createAdminClient: () => ({ from: () => chain }) };
});

import {
    INITIAL_ORDER_POLICY,
    calcDeposit,
    calcShippingCost,
    quoteOrder,
    fillPolicyVariables,
    formatFreeZones,
    formatLeadTime,
    orderPolicySchema,
    recalcDeposit,
} from '@/lib/config/orderPolicy';
import { fetchBankAccounts, fetchPaymentMethods } from '@/lib/config/banks.server';
import { getOrderPolicy, requireOrderPolicy } from '@/lib/orderPolicySettings';
import { INITIAL_HELP_CENTER, resolveHelpTopics } from '@/lib/config/helpCenter';

const custom = {
    depositPercent: 60,
    leadTimeWeeks: { min: 2, max: 4 },
    cutoffDays: [10, 20],
    shippingCost: 95,
    freeShippingZones: [{ department: 'Cortés', municipality: 'San Pedro Sula' }],
};

beforeEach(() => {
    db.result = { data: null, error: null };
    vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('reglas del pedido', () => {
    it('calcula anticipo y envío con lo que puso el admin', () => {
        expect(calcDeposit(1285, INITIAL_ORDER_POLICY)).toBe(642.5);
        expect(calcDeposit(1000, custom)).toBe(600);
        expect(calcShippingCost('Cortés', 'San Pedro Sula', custom)).toBe(0);
        expect(calcShippingCost('Francisco Morazán', 'Distrito Central', custom)).toBe(95);
        expect(calcShippingCost('Francisco Morazán', 'Distrito Central', INITIAL_ORDER_POLICY)).toBe(0);
    });

    it('el anticipo no cobra el envío ni lo descontado', () => {
        expect(quoteOrder({ subtotal: 1000, shipping: 140 }, INITIAL_ORDER_POLICY)).toEqual({ total: 1140, deposit: 500 });
        expect(quoteOrder({ subtotal: 1000, discount: 100, shipping: 140 }, INITIAL_ORDER_POLICY)).toEqual({ total: 1040, deposit: 450 });
        expect(quoteOrder({ subtotal: 1000, discount: 1000, shipping: 140 }, INITIAL_ORDER_POLICY)).toEqual({ total: 140, deposit: 140 });
    });

    it('un pedido existente conserva el porcentaje acordado', () => {
        expect(recalcDeposit(2000, { products: 1000, deposit: 500 }, custom)).toBe(1000);
        expect(recalcDeposit(2000, { products: 1000, deposit: 0 }, custom)).toBe(1200);
    });

    it('los textos siguen a las reglas', () => {
        expect(fillPolicyVariables('{anticipo} hoy, {saldo} al recibir, en {plazo}. Cierres: {dias_cierre} {otro}', custom)).toBe(
            '60% hoy, 40% al recibir, en 2 a 4 semanas. Cierres: 10 y 20 {otro}'
        );
        const faqs = JSON.stringify(
            resolveHelpTopics(INITIAL_HELP_CENTER, { payment: { cardEnabled: false, banks: [] }, policy: custom })
        );
        expect(faqs).toContain('San Pedro Sula');
        expect(faqs).toContain('L 95');
        expect(faqs).not.toMatch(/50%|L 140/);
        expect(formatFreeZones({ ...custom, freeShippingZones: [] })).toBeNull();
        expect(formatLeadTime({ ...custom, leadTimeWeeks: { min: 1, max: 1 } })).toBe('1 semana');
    });

    it('ordena los cierres y rechaza datos imposibles', () => {
        expect(orderPolicySchema.parse({ ...custom, cutoffDays: [20, 10, 10] }).cutoffDays).toEqual([10, 20]);
        for (const bad of [{ depositPercent: 0 }, { depositPercent: 120 }, { cutoffDays: [] }, { cutoffDays: [31] }, { leadTimeWeeks: { min: 5, max: 3 } }, { shippingCost: -1 }]) {
            expect(orderPolicySchema.safeParse({ ...custom, ...bad }).success).toBe(false);
        }
    });
});

describe('lectura desde el admin', () => {
    it('usa lo guardado', async () => {
        db.result = { data: { value: custom }, error: null };
        expect(await requireOrderPolicy()).toEqual(custom);
    });

    it('si la base falla, no calcula dinero pero sí muestra textos', async () => {
        db.result = { data: { value: custom }, error: null };
        await getOrderPolicy();
        db.result = { data: null, error: { message: 'caída' } };
        await expect(requireOrderPolicy()).rejects.toThrow();
        expect(await getOrderPolicy()).toEqual(custom);
    });

    it('nunca inventa cuentas ni formas de pago', async () => {
        db.result = { data: null, error: { message: 'caída' } };
        expect(await fetchBankAccounts()).toEqual([]);
        expect(await fetchPaymentMethods()).toEqual([]);
    });
});
