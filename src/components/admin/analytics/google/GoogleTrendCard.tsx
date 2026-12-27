import React from 'react';
import type { SearchTrendPoint } from '@/lib/search-console/types';
import { CARD_CLASS, formatNumber } from './styles';

const MAX_LABELS = 7;

/** Clics e impresiones tienen escalas muy distintas: cada una lleva su propia gráfica. */
function TrendBars({
    trend,
    metric,
    label,
    color,
}: {
    trend: SearchTrendPoint[];
    metric: 'clicks' | 'impressions';
    label: string;
    color: string;
}) {
    const max = Math.max(...trend.map((point) => point[metric]), 1);

    return (
        <div>
            <div className="flex items-center justify-between text-[11px] text-neutral-400 mb-2">
                <span>{label}</span>
                <span className="font-mono">máx. {formatNumber(max)}</span>
            </div>
            <div className="h-24 flex items-end gap-0.5 sm:gap-1 border-b border-white/[0.06]">
                {trend.map((point) => (
                    <div
                        key={point.period}
                        role="img"
                        aria-label={`${point.period}: ${formatNumber(point[metric])} ${label.toLowerCase()}`}
                        title={`${point.period} · ${formatNumber(point[metric])} ${label.toLowerCase()}`}
                        className="flex-1 min-w-0 h-full flex items-end"
                    >
                        <div
                            className={`w-full rounded-t-sm ${point[metric] > 0 ? color : 'bg-white/[0.06]'}`}
                            style={{ height: point[metric] > 0 ? `${Math.max((point[metric] / max) * 100, 3)}%` : '2px' }}
                        />
                    </div>
                ))}
            </div>
        </div>
    );
}

export default function GoogleTrendCard({ trend }: { trend: SearchTrendPoint[] }) {
    const step = Math.ceil(trend.length / MAX_LABELS);

    return (
        <div className={CARD_CLASS}>
            <div className="pb-3.5 border-b border-white/[0.06] mb-4">
                <h2 className="text-sm sm:text-base font-black text-white tracking-tight">Evolución en Google</h2>
            </div>
            {trend.length === 0 ? (
                <p className="text-xs text-neutral-500 text-center py-8">
                    La tienda no apareció en resultados de Google en este período.
                </p>
            ) : (
                <div className="space-y-5">
                    <TrendBars trend={trend} metric="clicks" label="Clics" color="bg-primary" />
                    <TrendBars trend={trend} metric="impressions" label="Impresiones" color="bg-white/40" />
                    {/* Misma rejilla que las barras, para que cada fecha quede bajo la suya */}
                    <div className="h-4 flex gap-0.5 sm:gap-1 text-[10px] font-mono text-neutral-500">
                        {trend.map((point, index) => (
                            <span key={point.period} className="flex-1 min-w-0 flex justify-center whitespace-nowrap">
                                {index % step === 0 &&
                                    (point.period.length > 7 ? point.period.slice(5) : point.period)}
                            </span>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
