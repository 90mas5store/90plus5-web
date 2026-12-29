import { formatLempiras } from '@/lib/accounting/report';
import type { AnalyticsSummary } from '@/lib/analytics/types';
import Kpis from './Kpis';
import { formatNumber, plural } from './numbers';

export default function AnalyticsKpiGrid({ data, loading }: { data: AnalyticsSummary; loading: boolean }) {
    const { uniqueVisitors, totalPageViews, orderMetrics, deltas } = data;
    const pages = uniqueVisitors > 0 ? (totalPageViews / uniqueVisitors).toFixed(1) : '0';
    const byCard = orderMetrics.totalOrders > 0 ? Math.round((orderMetrics.pixelpayOrdersCount / orderMetrics.totalOrders) * 100) : 0;
    return (
        <Kpis
            loading={loading}
            items={[
                {
                    label: 'Visitantes',
                    value: formatNumber(uniqueVisitors),
                    change: deltas?.uniqueVisitorsPct,
                    details: [`${pages} páginas cada uno`, `${formatNumber(data.realtimeActiveVisitors)} en la tienda ahora`],
                },
                {
                    label: 'Compran',
                    value: `${data.conversionRate}%`,
                    change: deltas?.conversionRatePct,
                    details: [`${data.cartRate ?? 0}% agrega al carrito`, `${data.checkoutAbandonmentRate ?? 0}% se va al pagar`],
                },
                {
                    label: 'Pedidos',
                    value: formatNumber(orderMetrics.totalOrders),
                    change: deltas?.totalOrdersPct,
                    details: [`${formatLempiras(orderMetrics.averageOrderValue)} en promedio`, `${formatLempiras(orderMetrics.revenuePerVisitor)} por visitante`],
                },
                {
                    label: 'Pagan con tarjeta',
                    value: `${byCard}%`,
                    details: [`${orderMetrics.depositPercentage}% deja anticipo`, `${orderMetrics.discountUsageRate}% usa cupón (${plural(orderMetrics.discountedOrdersCount, 'pedido', 'pedidos')})`],
                },
            ]}
        />
    );
}
