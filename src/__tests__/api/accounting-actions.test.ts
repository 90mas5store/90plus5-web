import { beforeEach, describe, expect, it, vi } from 'vitest';

const getAdminUser = vi.fn();
const log = vi.fn();
const saved = vi.fn();
const upsert = vi.fn();
const stored = vi.fn();

vi.mock('@/lib/auth/getAdminUser', () => ({ getAdminUser: () => getAdminUser() }));
vi.mock('@/lib/audit/writeAdminLog', () => ({ tryAdminLog: (...a: unknown[]) => log(...a) }));
vi.mock('@/lib/analytics/timezone', async (original) => ({ ...(await original<object>()), formatDateKeyInStoreTz: () => '2026-03-15' }));
vi.mock('@/lib/supabase/admin', () => ({
    createAdminClient: () => ({
        from: () => ({
            insert: (row: object) => ({ select: () => saved('insert', row) }),
            update: (row: object) => ({ eq: () => ({ select: () => saved('update', row) }) }),
            delete: () => ({ eq: () => ({ select: () => ({ maybeSingle: () => saved('delete') }) }) }),
            select: () => ({ eq: () => ({ maybeSingle: () => stored() }) }),
            upsert: (row: object) => upsert(row),
        }),
    }),
}));

import { deleteExpenseAction, saveDeliveryCostsAction, saveExpenseAction } from '@/app/admin/accounting-actions';

const ID = '11111111-1111-4111-8111-111111111111';
const expense = { id: null as string | null, spent_on: '2026-03-10', category: 'publicidad' as const, amount: 250.5, note: '  anuncios ' };

beforeEach(() => {
    vi.clearAllMocks();
    getAdminUser.mockResolvedValue({ id: 'a', email: 'admin@example.com' });
    saved.mockResolvedValue({ data: [{ id: ID }], error: null });
    stored.mockResolvedValue({ data: null, error: null });
    upsert.mockResolvedValue({ error: null });
});

describe('gastos', () => {
    it('sin sesión no guarda, borra ni cambia costos', async () => {
        getAdminUser.mockResolvedValue(null);
        for (const action of [() => saveExpenseAction(expense), () => deleteExpenseAction(ID), () => saveDeliveryCostsAction({ charged: 1, free: 1 }, false)]) {
            expect(await action()).toMatchObject({ success: false });
        }
        expect(saved).not.toHaveBeenCalled();
        expect(upsert).not.toHaveBeenCalled();
    });

    it('anota quién lo puso y lo deja en el registro', async () => {
        expect(await saveExpenseAction(expense)).toEqual({ success: true });
        expect(saved).toHaveBeenCalledWith('insert', { spent_on: '2026-03-10', category: 'publicidad', amount: 250.5, note: 'anuncios', created_by: 'admin@example.com' });
        expect(log).toHaveBeenCalledWith(expect.anything(), 'CREATE_EXPENSE', { subject: 'Publicidad · L 250.50', note: 'anuncios' });
    });

    it('rechaza montos y tipos que no existen; al corregir no cambia quién lo anotó', async () => {
        for (const bad of [{ amount: 0 }, { amount: NaN }, { category: 'x' as never }, { spent_on: 'ayer' }]) {
            expect((await saveExpenseAction({ ...expense, ...bad })).success).toBe(false);
        }
        expect(saved).not.toHaveBeenCalled();
        await saveExpenseAction({ ...expense, id: ID });
        expect(saved).toHaveBeenCalledWith('update', expect.not.objectContaining({ created_by: expect.anything() }));
    });

    it('si el gasto ya no está, lo dice', async () => {
        saved.mockResolvedValue({ data: null, error: null });
        expect(await deleteExpenseAction(ID)).toMatchObject({ success: false });
        expect(log).not.toHaveBeenCalled();
    });
});

describe('costo de entrega', () => {
    it('vale desde hoy y conserva los anteriores', async () => {
        await saveDeliveryCostsAction({ charged: 130, free: 0 }, false);
        expect(upsert).toHaveBeenCalledWith(expect.objectContaining({
            value: [{ from: '2000-01-01', charged: 120, free: 0 }, { from: '2026-03-15', charged: 130, free: 0 }],
        }));
        expect(log).toHaveBeenCalledWith(expect.anything(), 'UPDATE_DELIVERY_COST', {
            subject: 'Desde hoy', changes: [{ label: 'Con envío cobrado', before: 'L 120', after: 'L 130' }],
        });
    });

    it('para todos los pedidos deja un solo costo; si no se pueden leer los guardados, no los pisa', async () => {
        await saveDeliveryCostsAction({ charged: 130, free: 20 }, true);
        expect(upsert).toHaveBeenCalledWith(expect.objectContaining({ value: [{ from: '2000-01-01', charged: 130, free: 20 }] }));
        upsert.mockClear();
        stored.mockResolvedValue({ data: null, error: { message: 'x' } });
        expect(await saveDeliveryCostsAction({ charged: 1, free: 1 }, false)).toMatchObject({ success: false });
        expect(upsert).not.toHaveBeenCalled();
    });
});
