import React from 'react';
import type { SearchConsoleReport } from '@/lib/search-console/types';
import { DeltaBadge } from '../AnalyticsKpiGrid';
import { formatNumber, KPI_CLASS } from './styles';

function getDelta(current: number, previous?: number): number | null {
    return previous ? Math.round(((current - previous) / previous) * 100) : null;
}

export default function GoogleKpis({ report }: { report: SearchConsoleReport }) {
    const { totals, previousTotals: previous } = report;
    // Sin impresiones no existe una posición media: mostrar 0 parecería el primer lugar.
    const formatPosition = (metrics: typeof totals) => (metrics.impressions > 0 ? String(metrics.position) : '—');

    const items = [
        {
            label: 'Clics',
            value: formatNumber(totals.clicks),
            delta: getDelta(totals.clicks, previous?.clicks),
            before: previous && formatNumber(previous.clicks),
        },
        {
            label: 'Impresiones',
            value: formatNumber(totals.impressions),
            delta: getDelta(totals.impressions, previous?.impressions),
            before: previous && formatNumber(previous.impressions),
        },
        { label: 'CTR', value: `${totals.ctr}%`, delta: null, before: previous && `${previous.ctr}%` },
        {
            label: 'Posición media',
            value: formatPosition(totals),
            delta: null,
            before: previous && formatPosition(previous),
        },
    ];

    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {items.map((item) => (
                <div key={item.label} className={KPI_CLASS}>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 flex items-center justify-between gap-2">
                        <span className="truncate">{item.label}</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                            <DeltaBadge value={item.delta} />
                            <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                        </div>
                    </div>
                    <div className="text-2xl sm:text-3xl font-black text-white font-mono tracking-tight mt-2">
                        {item.value}
                    </div>
                    <p className="text-[11px] text-neutral-500 mt-1 truncate">
                        {item.before ? `Período anterior: ${item.before}` : 'Todo el historial disponible'}
                    </p>
                </div>
            ))}
        </div>
    );
}
