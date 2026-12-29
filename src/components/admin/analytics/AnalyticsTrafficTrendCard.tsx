'use client';

import { useState } from 'react';
import { CARD } from '@/components/admin/surfaces';
import { ListEmpty, ListLoading } from '@/components/admin/ui/ListState';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import Segmented from '@/components/admin/ui/Segmented';
import { HINT } from '@/components/admin/ui/styles';
import { formatLempiras } from '@/lib/accounting/report';
import { periodLabel } from '@/lib/analytics/periodLabel';
import type { AnalyticsHourlyStat, AnalyticsSummary } from '@/lib/analytics/types';
import { plural } from './numbers';
import TrendChart, { type TrendPoint } from './TrendChart';

interface AnalyticsTrafficTrendCardProps {
    viewsTrend: AnalyticsSummary['viewsTrend'];
    hourlyData: AnalyticsHourlyStat[];
    loading: boolean;
}

const MODES = [
    { value: 'daily', label: 'Por día' },
    { value: 'hourly', label: 'Por hora' },
] as const;

const line = (...parts: (string | false)[]) => parts.filter(Boolean).join(' · ');

export default function AnalyticsTrafficTrendCard({ viewsTrend, hourlyData, loading }: AnalyticsTrafficTrendCardProps) {
    const [mode, setMode] = useState<(typeof MODES)[number]['value']>('daily');
    const isDaily = mode === 'daily';
    const points: TrendPoint[] = isDaily
        ? viewsTrend.map(({ date, views, visitors, orders = 0, revenue = 0 }) => ({
              key: date,
              label: periodLabel(date),
              value: views,
              inner: visitors,
              marked: orders > 0,
              detail: line(plural(views, 'página vista', 'páginas vistas'), plural(visitors, 'visitante', 'visitantes'), orders > 0 && `${plural(orders, 'pedido', 'pedidos')} por ${formatLempiras(revenue)}`),
          }))
        : hourlyData.map(({ hour, views, orders }) => ({
              key: String(hour),
              label: `${hour % 12 || 12} ${hour < 12 ? 'am' : 'pm'}`,
              value: views,
              marked: orders > 0,
              detail: line(plural(views, 'página vista', 'páginas vistas'), orders > 0 && plural(orders, 'pedido', 'pedidos')),
          }));

    return (
        <section className={CARD}>
            <SectionHeader title="Movimiento en la tienda" description={isDaily ? 'Tocá una barra para ver ese día.' : 'A qué hora entran, en hora de Honduras.'} />
            <Segmented label="Movimiento en la tienda" options={MODES} value={mode} onChange={(value) => setMode(value)} className="mb-4" />
            {loading ? (
                <ListLoading label="Cargando movimiento" />
            ) : points.some(({ value }) => value > 0) ? (
                <>
                    <TrendChart key={mode} label={isDaily ? 'Movimiento por día' : 'Movimiento por hora'} points={points} />
                    <p className={`${HINT} mt-3`}>
                        {isDaily ? 'Barra completa: páginas vistas. Parte roja: visitantes. ' : ''}Punto blanco: hubo pedidos.
                    </p>
                </>
            ) : (
                <ListEmpty title="Sin visitas en estas fechas" />
            )}
        </section>
    );
}
