import type { ReactNode } from 'react';
import { ChevronRight, Pencil, Plus } from 'lucide-react';
import { CARD } from '@/components/admin/surfaces';
import { ADD_BUTTON } from '@/components/admin/ui/styles';
import { expenseSummary, formatLempiras } from '@/lib/accounting/report';
import type { AccountingReport } from '@/lib/accounting/types';

interface ProfitCardProps {
    report: AccountingReport;
    /** Con qué se compara: «el mes anterior a esta altura». */
    comparison: string;
    onAddExpense: () => void;
    onSeeExpenses: () => void;
    onEditDelivery: () => void;
}

const ROW = 'flex min-h-11 items-center justify-between gap-3 py-2 text-sm';
const ROW_BUTTON = `${ROW} w-full text-left hover:text-white`;
const AMOUNT = 'shrink-0 font-bold tabular-nums text-white';

const minus = (value: number) => (value > 0 ? `− ${formatLempiras(value)}` : formatLempiras(0));

function Line({ label, amount, onClick, icon }: { label: string; amount: string; onClick?: () => void; icon?: ReactNode }) {
    const content = (
        <>
            <span className="flex min-w-0 items-center gap-1.5 text-neutral-300">
                <span className="truncate">{label}</span>
                {icon}
            </span>
            <span className={AMOUNT}>{amount}</span>
        </>
    );
    return (
        <li>
            {onClick ? (
                <button type="button" onClick={onClick} className={ROW_BUTTON}>
                    {content}
                </button>
            ) : (
                <div className={ROW}>{content}</div>
            )}
        </li>
    );
}

export default function ProfitCard({ report, comparison, onAddExpense, onSeeExpenses, onEditDelivery }: ProfitCardProps) {
    const { totals, previousProfit, expenses } = report;
    const difference = previousProfit === null ? null : Math.round(totals.profit) - Math.round(previousProfit);
    const spentOn = expenseSummary(expenses).toLowerCase();
    const orders = totals.orders === 1 ? '1 pedido' : `${totals.orders} pedidos`;

    return (
        <section className={CARD}>
            <h2 className="text-sm text-neutral-400">{totals.profit < 0 ? 'Perdiste' : 'Te quedó de ganancia'}</h2>
            <p className={`mt-1 text-4xl sm:text-5xl font-black tracking-tight tabular-nums ${totals.profit < 0 ? 'text-rose-400' : 'text-white'}`}>
                {formatLempiras(Math.abs(totals.profit))}
            </p>
            <p className="mt-2 text-xs sm:text-sm text-neutral-400">
                {orders}
                {difference !== null && ' · '}
                {difference === 0 && `Igual que ${comparison}`}
                {!!difference && (
                    <>
                        <span className={`font-bold ${difference > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {formatLempiras(Math.abs(difference))} {difference > 0 ? 'más' : 'menos'}
                        </span>{' '}
                        que {comparison}
                    </>
                )}
            </p>

            <ul className="mt-4 divide-y divide-white/[0.06] border-t border-white/[0.06]">
                <Line label={totals.shippingCharged > 0 ? `Vendiste · ${formatLempiras(totals.shippingCharged)} de envíos` : 'Vendiste'} amount={formatLempiras(totals.sold)} />
                {totals.discounts > 0 && <Line label="Descuentos" amount={minus(totals.discounts)} />}
                <Line label="Costo de las camisas" amount={minus(totals.shirtsCost)} />
                <Line
                    label="Costo de entregar"
                    amount={minus(totals.deliveryCost)}
                    onClick={onEditDelivery}
                    icon={<Pencil aria-label="Cambiar" className="h-3.5 w-3.5 shrink-0 text-neutral-500" />}
                />
                {totals.uncosted > 0 && <Line label="Vendido sin costo puesto" amount={minus(totals.uncosted)} />}
                <Line
                    label={spentOn ? `Gastos · ${spentOn}` : 'Gastos'}
                    amount={minus(totals.expenses)}
                    onClick={expenses.length > 0 ? onSeeExpenses : undefined}
                    icon={expenses.length > 0 && <ChevronRight aria-hidden className="h-3.5 w-3.5 shrink-0 text-neutral-500" />}
                />
            </ul>
            <button type="button" onClick={onAddExpense} className={`${ADD_BUTTON} mt-3 w-full`}>
                <Plus aria-hidden className="h-4 w-4" />
                Anotar un gasto
            </button>
        </section>
    );
}
