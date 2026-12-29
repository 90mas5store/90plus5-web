import { expenseCategoryLabel } from '@/lib/config/accounting';
import type { Expense, Sale, SaleItem, Totals } from './types';

const cents = (value: number) => Math.round(value * 100) / 100;
const total = <T>(rows: T[], pick: (row: T) => number) => cents(rows.reduce((sum, row) => sum + pick(row), 0));

export function toTotals(sales: Sale[], expenses: Expense[]): Totals {
    const spent = total(expenses, (expense) => expense.amount);
    return {
        orders: sales.length,
        sold: total(sales, (sale) => sale.sold),
        shippingCharged: total(sales, (sale) => sale.shippingCharged),
        discounts: total(sales, (sale) => sale.discount),
        shirtsCost: total(sales, (sale) => sale.shirtsCost),
        deliveryCost: total(sales, (sale) => sale.deliveryCost),
        uncosted: total(sales, (sale) => sale.uncosted),
        expenses: spent,
        profit: cents(total(sales, (sale) => sale.profit) - spent),
    };
}

export interface ProductTotal {
    key: string;
    productId: string | null;
    name: string;
    team: string | null;
    image: string | null;
    units: number;
    revenue: number;
    /** Null si a alguna unidad le falta el costo. */
    profit: number | null;
}

/** Cuánto dejó cada camisa, de la que más a la que menos; al final las que no tienen costo. */
export function toProducts(sales: Sale[]): ProductTotal[] {
    const products = new Map<string, ProductTotal>();
    const add = (item: SaleItem) => {
        const key = item.productId ?? `${item.team ?? ''}|${item.name}`;
        const row = products.get(key) ?? { key, productId: item.productId, name: item.name, team: item.team, image: item.image, units: 0, revenue: 0, profit: 0 };
        row.units += item.quantity;
        row.revenue = cents(row.revenue + item.revenue);
        row.profit = row.profit === null || item.cost === null ? null : cents(row.profit + item.revenue - item.cost);
        products.set(key, row);
    };
    sales.forEach((sale) => sale.items.forEach(add));
    return [...products.values()].sort((a, b) => (b.profit ?? -Infinity) - (a.profit ?? -Infinity) || b.revenue - a.revenue);
}

/** «Publicidad, Empaque»: en qué se gastó, de más a menos. */
export function expenseSummary(expenses: Expense[]): string {
    const byCategory = new Map<string, number>();
    for (const { category, amount } of expenses) byCategory.set(category, (byCategory.get(category) ?? 0) + amount);
    return [...byCategory].sort((a, b) => b[1] - a[1]).map(([category]) => expenseCategoryLabel(category)).join(', ');
}

export const formatLempiras = (value: number) => `${value < 0 ? '− ' : ''}L ${Math.abs(Math.round(value)).toLocaleString('es-HN')}`;
export const marginOf = (profit: number, revenue: number) => (revenue > 0 ? Math.round((profit / revenue) * 100) : 0);
