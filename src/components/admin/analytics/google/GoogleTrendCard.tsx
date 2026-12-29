'use client';

import { useState } from 'react';
import { CARD } from '@/components/admin/surfaces';
import { ListEmpty } from '@/components/admin/ui/ListState';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import Segmented from '@/components/admin/ui/Segmented';
import { periodLabel } from '@/lib/analytics/periodLabel';
import type { SearchTrendPoint } from '@/lib/search-console/types';
import { plural } from '../numbers';
import TrendChart from '../TrendChart';

/** Clics y apariciones tienen escalas muy distintas: se ven por separado. */
const METRICS = [
    { value: 'clicks', label: 'Clics' },
    { value: 'impressions', label: 'Apariciones' },
] as const;

export default function GoogleTrendCard({ trend }: { trend: SearchTrendPoint[] }) {
    const [metric, setMetric] = useState<(typeof METRICS)[number]['value']>('clicks');
    return (
        <section className={CARD}>
            <SectionHeader title="Evolución en Google" description="Tocá una barra para ver esa fecha." />
            {trend.length === 0 ? (
                <ListEmpty title="La tienda no apareció en Google en estas fechas" />
            ) : (
                <>
                    <Segmented label="Evolución en Google" options={METRICS} value={metric} onChange={(value) => setMetric(value)} className="mb-4" />
                    <TrendChart
                        key={metric}
                        label="Evolución en Google"
                        points={trend.map(({ period, clicks, impressions }) => ({
                            key: period,
                            label: periodLabel(period),
                            value: metric === 'clicks' ? clicks : impressions,
                            detail: `${plural(clicks, 'clic', 'clics')} · ${plural(impressions, 'aparición', 'apariciones')}`,
                        }))}
                    />
                </>
            )}
        </section>
    );
}
