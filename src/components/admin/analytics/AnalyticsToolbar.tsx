'use client';

import { Download, Loader2, RefreshCw } from 'lucide-react';
import { CARD } from '@/components/admin/surfaces';
import Segmented from '@/components/admin/ui/Segmented';
import { TEXT_BUTTON } from '@/components/admin/ui/styles';
import { analyticsCsv, analyticsFileName, analyticsJson } from '@/lib/analytics/exportReport';
import type { AnalyticsRange } from '@/lib/analytics/types';
import { downloadFile } from '@/lib/downloadFile';
import { ANALYTICS_RANGES, ANALYTICS_VIEWS } from './analyticsTabs';
import type { useAnalyticsData } from './useAnalyticsData';

interface AnalyticsToolbarProps {
    analytics: ReturnType<typeof useAnalyticsData>;
    loading: boolean;
    onRefresh: () => void;
}

/** Qué se ve, de qué fechas, y llevarse los datos. */
export default function AnalyticsToolbar({ analytics, loading, onRefresh }: AnalyticsToolbarProps) {
    const { range, setRange, activeView, setActiveView, data, bestSellers, kitShares } = analytics;
    const isGoogle = activeView === 'google';
    const report = data && !isGoogle ? { data, range, bestSellers: bestSellers ?? [], kitShares: kitShares ?? [] } : null;
    // Google publica con días de atraso: ahí «Hoy» no existe
    const ranges = isGoogle ? ANALYTICS_RANGES.filter(({ value }) => value !== 'today') : ANALYTICS_RANGES;

    return (
        <section className={`${CARD} space-y-3`}>
            <Segmented label="Reporte" options={ANALYTICS_VIEWS} value={activeView} onChange={setActiveView} />
            {/* Los meses son siempre los mismos: no dependen de las fechas */}
            {activeView !== 'monthly' && (
                <>
                    <Segmented label="Fechas" options={ranges} value={range} onChange={(value: AnalyticsRange) => setRange(value)} />
                    <div className="flex flex-wrap items-center justify-between gap-x-4">
                        <button type="button" onClick={onRefresh} disabled={loading} className={TEXT_BUTTON}>
                            {loading ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : <RefreshCw aria-hidden className="h-4 w-4" />}
                            Actualizar
                        </button>
                        {report && (
                            <span className="flex items-center gap-4">
                                <button type="button" onClick={() => downloadFile(analyticsCsv(report), analyticsFileName(range, 'csv'), 'text/csv')} className={TEXT_BUTTON}>
                                    <Download aria-hidden className="h-4 w-4" />
                                    Excel
                                </button>
                                <button type="button" onClick={() => downloadFile(analyticsJson(report), analyticsFileName(range, 'json'), 'application/json')} className={TEXT_BUTTON}>
                                    <Download aria-hidden className="h-4 w-4" />
                                    JSON
                                </button>
                            </span>
                        )}
                    </div>
                </>
            )}
        </section>
    );
}
