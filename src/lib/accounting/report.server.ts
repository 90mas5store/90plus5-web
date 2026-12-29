import type { SupabaseClient } from '@supabase/supabase-js';
import { getStoreDayEndIso, getStoreDayStartIso } from '@/lib/analytics/timezone';
import { VARIANT_COST_SELECT } from '@/lib/catalog/variantCost';
import { DELIVERY_COSTS_KEY, deliveryCostsSchema, INITIAL_DELIVERY_COSTS, type DeliveryRate } from '@/lib/config/accounting';
import { comparisonPeriod, type Period } from './period';
import { toTotals } from './report';
import { deliveryRateOn, isSale, isUnconfirmed, toBanks, toDebts, toSale } from './sales';
import type { AccountingReport, Expense, PaymentRow, SaleRow } from './types';

const PAYMENTS = 'payments:payments!payments_order_id_fkey (amount, method, notes, status)';
const SALE_SELECT = `
    id, created_at, status, total_amount, subtotal, discount_amount, customer_name, sales_channel, shipping_department,
    order_items (product_id, quantity, unit_price, unit_cost, item_label, products (name, image_url, teams (name)), product_variants (${VARIANT_COST_SELECT})),
    ${PAYMENTS}
`;
const DEBT_SELECT = `id, created_at, status, total_amount, customer_name, ${PAYMENTS}`;
/** Supabase no entrega más de mil filas por consulta. */
const PAGE = 1000;

type Page = { data: unknown; error: { message: string } | null };

async function readAll<T>(query: (from: number, to: number) => PromiseLike<Page>): Promise<T[]> {
    const rows: T[] = [];
    for (;;) {
        const { data, error } = await query(rows.length, rows.length + PAGE - 1);
        if (error) throw new Error(error.message);
        const page = (data ?? []) as T[];
        rows.push(...page);
        if (page.length < PAGE) return rows;
    }
}

export async function readDeliveryCosts(supabase: SupabaseClient): Promise<DeliveryRate[]> {
    const { data, error } = await supabase.from('admin_settings').select('value').eq('key', DELIVERY_COSTS_KEY).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? deliveryCostsSchema.parse(data.value) : INITIAL_DELIVERY_COSTS;
}

const orders = (supabase: SupabaseClient, { start, end }: Period) =>
    readAll<SaleRow>((from, to) =>
        supabase
            .from('orders')
            .select(SALE_SELECT)
            .is('archived_at', null)
            .gte('created_at', getStoreDayStartIso(start))
            .lte('created_at', getStoreDayEndIso(end))
            .order('created_at', { ascending: false })
            .order('id')
            .range(from, to)
    );

const expenses = async (supabase: SupabaseClient, { start, end }: Period) =>
    (
        await readAll<Expense>((from, to) =>
            supabase
                .from('expenses')
                .select('id, spent_on, category, amount, note')
                .gte('spent_on', start)
                .lte('spent_on', end)
                .order('spent_on', { ascending: false })
                .order('id')
                .range(from, to)
        )
    ).map((expense) => ({ ...expense, amount: Number(expense.amount) }));

/** Todo lo que muestra Contabilidad de un período, con las cuentas ya hechas. */
export async function buildAccountingReport(supabase: SupabaseClient, period: Period, today: string): Promise<AccountingReport> {
    const before = comparisonPeriod(period, today);
    const [rates, rows, previousRows, spent, previousSpent, allOrders, payments] = await Promise.all([
        readDeliveryCosts(supabase),
        orders(supabase, period),
        orders(supabase, before),
        expenses(supabase, period),
        expenses(supabase, before),
        readAll<SaleRow>((from, to) =>
            supabase.from('orders').select(DEBT_SELECT).is('archived_at', null).order('created_at').order('id').range(from, to)
        ),
        readAll<PaymentRow>((from, to) =>
            supabase
                .from('payments')
                .select('amount, method, notes, status, orders!payments_order_id_fkey!inner (archived_at)')
                .is('orders.archived_at', null)
                .gte('verified_at', getStoreDayStartIso(period.start))
                .lte('verified_at', getStoreDayEndIso(period.end))
                .order('verified_at')
                .order('id')
                .range(from, to)
        ),
    ]);

    const toSales = (list: SaleRow[]) => list.filter((row) => isSale(row.status)).map((row) => toSale(row, rates));
    const sales = toSales(rows);
    const previousSales = toSales(previousRows);
    const waiting = rows.filter((row) => isUnconfirmed(row.status));
    const rate = deliveryRateOn(today, rates);

    return {
        totals: toTotals(sales, spent),
        previousProfit: previousSales.length + previousSpent.length > 0 ? toTotals(previousSales, previousSpent).profit : null,
        sales,
        unconfirmed: { orders: waiting.length, total: waiting.reduce((sum, row) => sum + (Number(row.total_amount) || 0), 0) },
        debts: toDebts(allOrders),
        banks: toBanks(payments),
        expenses: spent,
        delivery: { charged: rate.charged, free: rate.free },
    };
}
