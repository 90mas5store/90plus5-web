'use client';

import { formatLempiras } from '@/lib/accounting/report';
import { getCountryFlag } from '@/lib/analytics/geo';
import type { AnalyticsSummary } from '@/lib/analytics/types';
import BreakdownCard from './BreakdownCard';
import { plural } from './numbers';

interface AudienceCardProps {
    data: AnalyticsSummary;
    loading: boolean;
}

const orders = (count: number) => plural(count, 'pedido', 'pedidos');

export function SourcesReport({ data, loading }: AudienceCardProps) {
    const { trafficSources, deviceBreakdown, matchdayMetrics } = data;
    const toBar = (label: string, item: { sessions: number; orders: number; percentage: number; conversionRate: number }) => ({
        key: label,
        label,
        details: [`${item.percentage}% de las visitas`, item.orders > 0 && `${orders(item.orders)} (${item.conversionRate}% compra)`],
        value: plural(item.sessions, 'visita', 'visitas'),
        amount: item.sessions,
    });
    return (
        <BreakdownCard
            title="Cómo llegan"
            loading={loading}
            views={[
                {
                    key: 'sources',
                    label: 'Canal',
                    description: 'De dónde vienen y desde dónde compran más.',
                    empty: 'Sin visitas en estas fechas',
                    items: trafficSources.map((item) => toBar(item.source, item)),
                    note: matchdayMetrics?.totalClicks > 0 && `Matchday: ${plural(matchdayMetrics.totalClicks, 'toque', 'toques')} de ${plural(matchdayMetrics.uniqueUsers, 'persona', 'personas')}.`,
                },
                {
                    key: 'devices',
                    label: 'Aparato',
                    description: 'Celular, computadora o tableta.',
                    empty: 'Sin visitas en estas fechas',
                    items: deviceBreakdown.map((item) => toBar(item.device, item)),
                },
            ]}
        />
    );
}

export function PlacesReport({ data, loading }: AudienceCardProps) {
    const visitors = (count: number) => plural(count, 'visitante', 'visitantes');
    return (
        <BreakdownCard
            title="De dónde son"
            loading={loading}
            views={[
                {
                    key: 'shipping',
                    label: 'Envíos',
                    description: 'Departamento que escribieron en el pedido.',
                    empty: 'Sin envíos en estas fechas',
                    items: (data.shippingRegions ?? []).map((item) => ({
                        key: item.department,
                        label: item.department,
                        details: [item.topMunicipality && `Más en ${item.topMunicipality}`, formatLempiras(item.revenue), `${item.percentage}%`],
                        value: orders(item.orders),
                        amount: item.orders,
                    })),
                },
                {
                    key: 'countries',
                    label: 'Países',
                    description: 'Aproximado, según la conexión de cada visita.',
                    empty: 'Sin visitas en estas fechas',
                    items: data.topCountries.map((item) => ({
                        key: item.code,
                        label: `${item.flag} ${item.name}`,
                        details: [`${item.percentage}%`],
                        value: visitors(item.count),
                        amount: item.count,
                    })),
                },
                {
                    key: 'cities',
                    label: 'Ciudades',
                    description: 'Aproximado: a veces muestra la ciudad del proveedor de internet.',
                    empty: 'Sin visitas en estas fechas',
                    items: data.topCities.map((item) => ({
                        key: `${item.city}-${item.country}`,
                        label: `${getCountryFlag(item.country)} ${item.city}`,
                        details: [`${item.percentage}%`],
                        value: visitors(item.count),
                        amount: item.count,
                    })),
                },
            ]}
        />
    );
}
