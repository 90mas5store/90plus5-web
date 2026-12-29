import { getStatusLabel } from '@/lib/config/orderStatus';
import { getSalesChannelLabel } from '@/lib/config/salesChannels';
import type { Expense, Sale } from './types';
import { expenseCategoryLabel } from '@/lib/config/accounting';

/** Un nombre que empieza con «=» o «+» no debe correr como fórmula en Excel. */
const text = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replace(/"/g, '""')}"`;
const money = (value: number) => value.toFixed(2);
const line = (cells: string[]) => cells.join(',');

export function salesToCsv(sales: Sale[], expenses: Expense[]): string {
    return `\uFEFF${[
        line(['Pedido', 'Fecha', 'Canal', 'Cliente', 'Estado', 'Vendido', 'Envío cobrado', 'Descuento', 'Total', 'Costo de camisas', 'Costo de entrega', 'Vendido sin costo', 'Ganancia', 'Cobrado', 'Banco']),
        ...sales.map((sale) =>
            line([
                sale.id.slice(0, 8).toUpperCase(),
                sale.date,
                text(getSalesChannelLabel(sale.channel)),
                text(sale.customer),
                text(getStatusLabel(sale.status)),
                ...[sale.sold, sale.shippingCharged, sale.discount, sale.total, sale.shirtsCost, sale.deliveryCost, sale.uncosted, sale.profit, sale.collected].map(money),
                text(sale.banks.join(' | ')),
            ])
        ),
        ...(expenses.length > 0 ? ['', line(['Gastos', 'Fecha', 'Tipo', 'Nota', 'Monto'])] : []),
        ...expenses.map((expense) => line(['', expense.spent_on, text(expenseCategoryLabel(expense.category)), text(expense.note ?? ''), money(expense.amount)])),
    ].join('\n')}`;
}
