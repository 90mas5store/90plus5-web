'use server'

import { getAdminUser } from '@/lib/auth/getAdminUser';
import { createAdminClient } from '@/lib/supabase/admin';
import { tryAdminLog } from '@/lib/audit/writeAdminLog';
import { ADMIN_LOG } from '@/lib/config/adminLog';
import { DELIVERY_COSTS_KEY, deliveryCostsSchema, expenseCategoryLabel, expenseSchema, FIRST_DAY, type ExpenseInput } from '@/lib/config/accounting';
import { deliveryRateOn } from '@/lib/accounting/sales';
import { readDeliveryCosts } from '@/lib/accounting/report.server';
import { formatDateKeyInStoreTz } from '@/lib/analytics/timezone';
import { formatPrice } from '@/lib/products/price';

type Result = { success: true } | { success: false; error: string };

const EXPIRED: Result = { success: false, error: 'Tu sesión venció. Volvé a entrar y probá de nuevo.' };
const lempiras = (value: number) => `L ${formatPrice(value)}`;
const NOT_SAVED: Result = { success: false, error: 'No se pudo guardar. No se cambió nada: volvé a intentar.' };
const GONE: Result = { success: false, error: 'Ese gasto ya no existe.' };

/** Anota un gasto, o corrige uno que ya estaba. */
export async function saveExpenseAction(input: ExpenseInput): Promise<Result> {
    const user = await getAdminUser();
    if (!user) return EXPIRED;

    const parsed = expenseSchema.safeParse(input);
    if (!parsed.success) return { success: false, error: parsed.error.issues[0].message };

    const { id, ...expense } = parsed.data;
    const row = { ...expense, note: expense.note || null };
    const table = createAdminClient().from('expenses');
    const { data, error } = id
        ? await table.update(row).eq('id', id).select('id')
        : await table.insert({ ...row, created_by: user.email ?? user.id }).select('id');
    if (error) {
        console.error('[gastos]', error);
        return NOT_SAVED;
    }
    if (!data?.length) return GONE;

    await tryAdminLog(user, id ? ADMIN_LOG.expenseUpdated : ADMIN_LOG.expenseCreated, {
        subject: `${expenseCategoryLabel(expense.category)} · ${lempiras(expense.amount)}`,
        note: row.note,
    });
    return { success: true };
}

export async function deleteExpenseAction(id: string): Promise<Result> {
    const user = await getAdminUser();
    if (!user) return EXPIRED;

    const { data, error } = await createAdminClient().from('expenses').delete().eq('id', id).select('category, amount, note').maybeSingle();
    if (error) {
        console.error('[gastos]', error);
        return NOT_SAVED;
    }
    if (!data) return GONE;

    await tryAdminLog(user, ADMIN_LOG.expenseDeleted, {
        subject: `${expenseCategoryLabel(data.category)} · ${lempiras(Number(data.amount))}`,
        note: data.note,
    });
    return { success: true };
}

/**
 * Cambia lo que cuesta entregar. Por defecto vale desde hoy, para no mover las cuentas pasadas;
 * con `everything` se aplica también a los pedidos anteriores.
 */
export async function saveDeliveryCostsAction(costs: { charged: number; free: number }, everything: boolean): Promise<Result> {
    const user = await getAdminUser();
    if (!user) return EXPIRED;

    const today = formatDateKeyInStoreTz(new Date());
    const supabase = createAdminClient();
    try {
        const saved = await readDeliveryCosts(supabase);
        const before = deliveryRateOn(today, saved);
        const next = { charged: costs.charged, free: costs.free, from: everything ? FIRST_DAY : today };
        const parsed = deliveryCostsSchema.safeParse(everything ? [next] : [...saved.filter((rate) => rate.from !== today), next]);
        if (!parsed.success) return { success: false, error: 'Revisá los montos.' };

        const { error } = await supabase
            .from('admin_settings')
            .upsert({ key: DELIVERY_COSTS_KEY, value: parsed.data, updated_at: new Date().toISOString() });
        if (error) throw error;

        await tryAdminLog(user, ADMIN_LOG.deliveryCostChanged, {
            subject: everything ? 'Para todos los pedidos' : 'Desde hoy',
            changes: [
                { label: 'Con envío cobrado', before: lempiras(before.charged), after: lempiras(next.charged) },
                { label: 'Entrega sin cobro', before: lempiras(before.free), after: lempiras(next.free) },
            ].filter((change) => change.before !== change.after),
        });
        return { success: true };
    } catch (error) {
        console.error('[costo de entrega]', error);
        return NOT_SAVED;
    }
}
