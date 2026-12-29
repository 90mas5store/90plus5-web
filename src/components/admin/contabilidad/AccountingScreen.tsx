'use client';

import { useState } from 'react';
import QuickSaleSheet from '@/components/admin/orders/quick-sale/QuickSaleSheet';
import { CARD } from '@/components/admin/surfaces';
import Segmented from '@/components/admin/ui/Segmented';
import { ADD_BUTTON } from '@/components/admin/ui/styles';
import { salesToCsv } from '@/lib/accounting/csv';
import { comparisonLabel } from '@/lib/accounting/period';
import type { Expense } from '@/lib/accounting/types';
import AccountingHeader from './AccountingHeader';
import CollectionsView from './CollectionsView';
import DeliveryCostSheet from './DeliveryCostSheet';
import DetailView, { type DetailList } from './DetailView';
import ExpenseSheet from './ExpenseSheet';
import PeriodPicker from './PeriodPicker';
import SummaryView from './SummaryView';
import { useAccountingReport } from './useAccountingReport';
import { ACCOUNTING_VIEWS } from './views';

type OpenSheet = { kind: 'sale' | 'delivery' } | { kind: 'expense'; expense?: Expense } | null;

function download(content: string, filename: string) {
    const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
    const link = Object.assign(document.createElement('a'), { href: url, download: filename });
    link.click();
    URL.revokeObjectURL(url);
}

export default function AccountingScreen() {
    const { today, period, setPeriod, view, setView, report, failed, loading, reload } = useAccountingReport();
    const [sheet, setSheet] = useState<OpenSheet>(null);
    const [list, setList] = useState<DetailList>('pedidos');
    const close = () => setSheet(null);
    const addExpense = () => setSheet({ kind: 'expense' });
    const hasRows = !!report && report.sales.length + report.expenses.length > 0;

    return (
        <div className="mx-auto max-w-6xl space-y-3 sm:space-y-4">
            <AccountingHeader
                onQuickSale={() => setSheet({ kind: 'sale' })}
                onDownload={hasRows ? () => download(salesToCsv(report.sales, report.expenses), `contabilidad-${period.start}-a-${period.end}.csv`) : undefined}
            />
            <div className="flex flex-col gap-2 md:flex-row-reverse md:items-center md:justify-between">
                <PeriodPicker period={period} today={today} onChange={setPeriod} />
                <Segmented label="Qué ver" options={ACCOUNTING_VIEWS} value={view} onChange={(next) => setView(next)} className="md:w-96" />
            </div>

            {failed && (
                <div role="alert" className={`${CARD} space-y-3 text-center`}>
                    <p className="text-sm text-neutral-300">No se pudieron leer las cuentas.</p>
                    <button type="button" onClick={reload} className={ADD_BUTTON}>
                        Volver a intentar
                    </button>
                </div>
            )}
            {!report && !failed && <div role="status" aria-label="Haciendo las cuentas" className={`${CARD} h-96 animate-pulse motion-reduce:animate-none`} />}
            {report && (
                <div aria-busy={loading} className={`transition-opacity ${loading ? 'opacity-50' : ''}`}>
                    {view === 'resumen' && (
                        <SummaryView
                            report={report}
                            comparison={comparisonLabel(period, today)}
                            onAddExpense={addExpense}
                            onSeeExpenses={() => {
                                setList('gastos');
                                setView('detalle');
                            }}
                            onSeeDebts={() => setView('cobros')}
                            onEditDelivery={() => setSheet({ kind: 'delivery' })}
                        />
                    )}
                    {view === 'cobros' && <CollectionsView debts={report.debts} banks={report.banks} />}
                    {view === 'detalle' && (
                        <DetailView
                            report={report}
                            list={list}
                            onListChange={setList}
                            onAddExpense={addExpense}
                            onEditExpense={(expense) => setSheet({ kind: 'expense', expense })}
                        />
                    )}
                </div>
            )}

            {sheet?.kind === 'expense' && <ExpenseSheet expense={sheet.expense} today={today} onSaved={reload} onClose={close} />}
            {sheet?.kind === 'delivery' && report && <DeliveryCostSheet current={report.delivery} onSaved={reload} onClose={close} />}
            <QuickSaleSheet isOpen={sheet?.kind === 'sale'} onClose={close} onSuccess={reload} />
        </div>
    );
}
