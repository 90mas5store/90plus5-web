'use client';

import { useMemo, useState } from 'react';
import { CARD } from '@/components/admin/surfaces';
import { formatLempiras, toProducts } from '@/lib/accounting/report';
import type { AccountingReport } from '@/lib/accounting/types';
import LinkCard from './LinkCard';
import MissingCostsSheet from './MissingCostsSheet';
import ProductRows from './ProductRows';
import ProfitCard from './ProfitCard';

interface SummaryViewProps {
    report: AccountingReport;
    comparison: string;
    onAddExpense: () => void;
    onSeeExpenses: () => void;
    onSeeDebts: () => void;
    onEditDelivery: () => void;
}

const TOP = 5;

export default function SummaryView({ report, onSeeDebts, ...profit }: SummaryViewProps) {
    const [showMissing, setShowMissing] = useState(false);
    const products = useMemo(() => toProducts(report.sales), [report.sales]);
    const best = products.filter((product) => product.profit !== null && product.profit > 0).slice(0, TOP);
    const missing = report.sales.flatMap((sale) => sale.items).filter((item) => item.cost === null).reduce((sum, item) => sum + item.quantity, 0);
    const owed = report.debts.reduce((sum, debt) => sum + debt.owed, 0);
    const { unconfirmed, debts } = report;

    return (
        <div className="grid grid-cols-1 items-start gap-3 sm:gap-4 lg:grid-cols-2">
            <div>
                <ProfitCard report={report} {...profit} />
                {unconfirmed.orders > 0 && (
                    <p className="px-1 pt-3 text-xs text-neutral-400">
                        No se {unconfirmed.orders === 1 ? 'cuenta 1 pedido' : `cuentan ${unconfirmed.orders} pedidos`} sin anticipo confirmado ({formatLempiras(unconfirmed.total)}).
                    </p>
                )}
            </div>
            <div className="space-y-3 sm:space-y-4">
                {missing > 0 && (
                    <LinkCard
                        warning
                        title={missing === 1 ? '1 camisa sin costo' : `${missing} camisas sin costo`}
                        detail="La ganancia no las cuenta hasta que lo pongás"
                        onClick={() => setShowMissing(true)}
                    />
                )}
                {debts.length > 0 && (
                    <LinkCard
                        title={`Hoy te deben ${formatLempiras(owed)}`}
                        detail={debts.length === 1 ? '1 pedido con saldo pendiente' : `${debts.length} pedidos con saldo pendiente`}
                        onClick={onSeeDebts}
                    />
                )}
                {best.length > 0 && (
                    <section className={CARD}>
                        <h2 className="mb-1 text-base font-black text-white tracking-tight">Lo que más te dejó</h2>
                        <ProductRows products={best} />
                    </section>
                )}
            </div>
            {showMissing && <MissingCostsSheet sales={report.sales} onClose={() => setShowMissing(false)} />}
        </div>
    );
}
