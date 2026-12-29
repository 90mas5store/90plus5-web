'use client';

import { CARD } from '@/components/admin/surfaces';
import { ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import { HINT } from '@/components/admin/ui/styles';
import type { MatchdayRow } from '@/lib/analytics/matchdayReport';
import type { MonthlyRow } from '@/lib/analytics/monthlyFunnel';
import MonthlyRows from './MonthlyRows';
import { useAdminReport } from '@/hooks/useAdminReport';

const percent = (part: number, whole: number) => `${Math.round((part / whole) * 100)}%`;

const MATCHDAY_COLUMNS: Array<{ key: keyof MatchdayRow; label: string }> = [
    { key: 'homeViews', label: 'Lo vieron en la portada' },
    { key: 'productViews', label: 'Lo vieron en una camisa' },
    { key: 'clicks', label: 'Lo tocaron' },
    { key: 'carts', label: 'Al carrito después' },
    { key: 'couponOrders', label: 'Pedidos con el cupón' },
];

/** Cada número, y contra cuál se compara. */
const STAGES: Array<{ key: keyof MonthlyRow; label: string; of?: keyof MonthlyRow; measured?: boolean }> = [
    { key: 'visits', label: 'Visitas', measured: true },
    { key: 'productViews', label: 'Vieron una camisa', of: 'visits', measured: true },
    { key: 'carts', label: 'Al carrito', of: 'productViews', measured: true },
    { key: 'checkouts', label: 'Empezaron a pagar', of: 'carts', measured: true },
    { key: 'orders', label: 'Pedidos' },
    { key: 'repeatBuyers', label: 'Volvieron a comprar', of: 'buyers' },
];

export default function AnalyticsMonthlyCard() {
    const { report, failed, retry } = useAdminReport<{ months: MonthlyRow[]; matchday: MatchdayRow[] }>('/api/admin/analytics/monthly');
    if (!report) return <section className={CARD}>{failed ? <LoadFailed onRetry={retry} /> : <ListLoading label="Cargando meses" />}</section>;

    return (
        <>
            <section className={CARD}>
                <SectionHeader title="Mes a mes" description="El porcentaje compara con el paso anterior; en «Volvieron a comprar», con los compradores del mes." />
                <MonthlyRows
                    label="Mes a mes"
                    rows={report.months}
                    columns={STAGES.map(({ key, label, of, measured }) => ({
                        key,
                        label,
                        cell: (row) => (
                            <>
                                {/* Un mes sin ninguna visita es un mes sin medición, no un cero */}
                                {measured && row.visits === 0 ? '–' : row[key]}
                                {of && Number(row[of]) > 0 && <span className="text-xs font-semibold text-neutral-400"> {percent(Number(row[key]), Number(row[of]))}</span>}
                            </>
                        ),
                    }))}
                />
                <p className={`${HINT} mt-2 border-t border-white/[0.06] pt-3.5`}>
                    Las visitas solo incluyen a quienes aceptaron la medición; los pedidos se cuentan todos, también los de WhatsApp. Por eso no se comparan entre sí.
                </p>
            </section>
            <section className={CARD}>
                <SectionHeader title="Matchday" description="Visitas que vieron un partido y qué hicieron después. Si pasan dos meses sin carritos ni pedidos, conviene quitarlo." />
                <MonthlyRows label="Matchday por mes" rows={report.matchday} columns={MATCHDAY_COLUMNS.map(({ key, label }) => ({ key, label, cell: (row) => row[key] }))} />
            </section>
        </>
    );
}
