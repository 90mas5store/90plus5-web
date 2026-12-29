'use client';

import { CARD } from '@/components/admin/surfaces';
import { ListEmpty, ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import { HINT } from '@/components/admin/ui/styles';
import { useAdminReport } from '@/hooks/useAdminReport';
import { periodLabel } from '@/lib/analytics/periodLabel';
import type { AnalyticsRange } from '@/lib/analytics/types';
import type { VisitsReport } from '@/lib/analytics/visits';
import Bars from './Bars';
import { plural } from './numbers';
import TrendChart from './TrendChart';

const visits = (count: number) => plural(count, 'visita', 'visitas');

/** Todas las visitas, también las de quienes no aceptaron la medición. */
export default function AnalyticsVisitsCard({ range }: { range: AnalyticsRange }) {
    const { report, failed, retry } = useAdminReport<VisitsReport>(`/api/admin/analytics/visits?range=${range}`);
    return (
        <section className={CARD}>
            <SectionHeader title="Todas las visitas" description="Conteo anónimo: incluye a quienes no aceptaron la medición." />
            {failed ? (
                <LoadFailed onRetry={retry} />
            ) : !report ? (
                <ListLoading label="Cargando visitas" />
            ) : report.total === 0 ? (
                <ListEmpty title="Sin visitas contadas en estas fechas" />
            ) : (
                <>
                    <p className="text-2xl font-black tracking-tight text-white sm:text-3xl">{visits(report.total)}</p>
                    {report.dailyAverage !== null && <p className="mb-4 mt-1 text-xs text-neutral-400">{visits(report.dailyAverage)} por día en promedio, sin contar hoy</p>}
                    {report.days.length > 1 && (
                        <TrendChart
                            key={range}
                            label="Visitas por día"
                            points={report.days.map(({ day, visits: count }) => ({ key: day, label: periodLabel(day), value: count, detail: visits(count) }))}
                        />
                    )}
                    <div className="mt-4 border-t border-white/[0.06] pt-4">
                        <h3 className="mb-3 text-sm font-bold text-white">De dónde llegan</h3>
                        <Bars
                            items={report.sources.map(({ source, visits: count }) => ({
                                key: source,
                                label: source,
                                details: [`${Math.round((count / report.total) * 100)}%`],
                                value: visits(count),
                                amount: count,
                            }))}
                        />
                    </div>
                    <p className={`${HINT} mt-2`}>
                        {report.since && `Se cuenta desde el ${periodLabel(report.since)}. `}Si alguien entra dos veces, son dos visitas. Los demás números de esta pantalla solo incluyen a quienes aceptaron.
                    </p>
                </>
            )}
        </section>
    );
}
