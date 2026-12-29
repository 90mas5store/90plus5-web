'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { CARD, INPUT } from '@/components/admin/surfaces';
import Segmented from '@/components/admin/ui/Segmented';
import { ADD_BUTTON } from '@/components/admin/ui/styles';
import { formatDay } from '@/lib/accounting/period';
import { formatLempiras, toProducts } from '@/lib/accounting/report';
import type { AccountingReport, Expense, Sale } from '@/lib/accounting/types';
import { expenseCategoryLabel } from '@/lib/config/accounting';
import { getStatusLabel } from '@/lib/config/orderStatus';
import { orderPath } from '@/lib/config/routes';
import { getSalesChannelLabel, SALES_CHANNELS } from '@/lib/config/salesChannels';
import ProductRows from './ProductRows';

export type DetailList = 'pedidos' | 'camisas' | 'gastos';

interface DetailViewProps {
    report: AccountingReport;
    list: DetailList;
    onListChange: (list: DetailList) => void;
    onAddExpense: () => void;
    onEditExpense: (expense: Expense) => void;
}

const PAGE = 20;
const ROW = 'flex min-h-16 w-full items-center justify-between gap-3 py-2.5 text-left';
const NAME = 'block truncate text-sm font-bold text-white';
const DETAIL = 'block text-xs text-neutral-400';
const AMOUNT = 'block text-sm font-bold tabular-nums';
const Empty = ({ children }: { children: string }) => <p className="py-8 text-center text-sm text-neutral-400">{children}</p>;

export default function DetailView({ report, list, onListChange, onAddExpense, onEditExpense }: DetailViewProps) {
    const { sales, expenses } = report;
    const [channel, setChannel] = useState('');
    const [shown, setShown] = useState(PAGE);

    const channels = SALES_CHANNELS.filter(({ value }) => sales.some((sale) => sale.channel === value));
    // Al cambiar de mes puede no haber ventas del canal elegido
    const filter = channels.some(({ value }) => value === channel) ? channel : '';
    const visible = useMemo(() => (filter ? sales.filter((sale) => sale.channel === filter) : sales), [sales, filter]);
    const products = useMemo(() => toProducts(visible), [visible]);
    const total = { pedidos: visible.length, camisas: products.length, gastos: expenses.length }[list];

    return (
        <section className={CARD}>
            <Segmented
                label="Qué lista ver"
                value={list}
                onChange={(next) => {
                    onListChange(next);
                    setShown(PAGE);
                }}
                options={[
                    { value: 'pedidos', label: 'Pedidos' },
                    { value: 'camisas', label: 'Camisas' },
                    { value: 'gastos', label: 'Gastos' },
                ]}
            />

            {list !== 'gastos' && channels.length > 1 && (
                <select
                    aria-label="Por dónde se vendió"
                    value={filter}
                    onChange={(event) => {
                        setChannel(event.target.value);
                        setShown(PAGE);
                    }}
                    className={`${INPUT} mt-3 min-h-11 !text-base sm:!text-sm [&>option]:bg-[#0a0c10]`}
                >
                    <option value="">Todas las ventas</option>
                    {channels.map(({ value, label }) => (
                        <option key={value} value={value}>
                            {label}
                        </option>
                    ))}
                </select>
            )}
            {list === 'gastos' && (
                <button type="button" onClick={onAddExpense} className={`${ADD_BUTTON} mt-3 w-full`}>
                    <Plus aria-hidden className="h-4 w-4" />
                    Anotar un gasto
                </button>
            )}

            <div className="mt-2">
                {list === 'pedidos' && <SaleRows sales={visible.slice(0, shown)} />}
                {list === 'camisas' && <ProductRows products={products.slice(0, shown)} />}
                {list === 'gastos' && <ExpenseRows expenses={expenses.slice(0, shown)} onEdit={onEditExpense} />}
                {total === 0 && <Empty>{list === 'gastos' ? 'No anotaste gastos en estas fechas.' : 'No hay ventas en estas fechas.'}</Empty>}
            </div>
            {total > shown && (
                <button type="button" onClick={() => setShown(shown + PAGE)} className={`${ADD_BUTTON} mt-3 w-full`}>
                    Ver más ({total - shown})
                </button>
            )}
        </section>
    );
}

function SaleRows({ sales }: { sales: Sale[] }) {
    return (
        <ul className="divide-y divide-white/[0.06]">
            {sales.map((sale) => (
                <li key={sale.id}>
                    <Link href={orderPath(sale.id)} className={ROW}>
                        <span className="min-w-0">
                            <span className={NAME}>{sale.customer}</span>
                            <span className={DETAIL}>
                                {formatDay(sale.date)} · {getStatusLabel(sale.status)} · {getSalesChannelLabel(sale.channel)}
                            </span>
                        </span>
                        <span className="shrink-0 text-right">
                            <span className={`${AMOUNT} text-white`}>{formatLempiras(sale.total)}</span>
                            <span className={`block text-xs ${sale.uncosted > 0 ? 'text-amber-300' : sale.profit < 0 ? 'text-rose-400' : 'text-neutral-400'}`}>
                                {sale.uncosted > 0 ? 'Falta un costo' : `${sale.profit < 0 ? 'Perdiste' : 'Te dejó'} ${formatLempiras(Math.abs(sale.profit))}`}
                            </span>
                        </span>
                    </Link>
                </li>
            ))}
        </ul>
    );
}

function ExpenseRows({ expenses, onEdit }: { expenses: Expense[]; onEdit: (expense: Expense) => void }) {
    return (
        <ul className="divide-y divide-white/[0.06]">
            {expenses.map((expense) => (
                <li key={expense.id}>
                    <button type="button" onClick={() => onEdit(expense)} className={ROW}>
                        <span className="min-w-0">
                            <span className={NAME}>{expense.note || expenseCategoryLabel(expense.category)}</span>
                            <span className={DETAIL}>{[formatDay(expense.spent_on), expense.note && expenseCategoryLabel(expense.category)].filter(Boolean).join(' · ')}</span>
                        </span>
                        <span className={`${AMOUNT} shrink-0 text-white`}>{formatLempiras(expense.amount)}</span>
                    </button>
                </li>
            ))}
        </ul>
    );
}
