'use client';

import CopyButton from '@/components/admin/CopyButton';
import { formatLempiras } from '@/lib/accounting/report';
import type { BestSellerItem, ShareStatItem } from '@/lib/analytics/reports';
import type { AnalyticsSummary } from '@/lib/analytics/types';
import { formatDate } from '@/lib/utils';
import BreakdownCard from './BreakdownCard';
import { formatNumber, plural } from './numbers';

/** Una camisa con muchas vistas y ninguna venta merece revisión. */
const VIEWS_WORTH_CHECKING = 5;
const SHOWN = 10;

interface ShirtsReportProps {
    data: AnalyticsSummary;
    bestSellers: BestSellerItem[] | null;
    kitShares: ShareStatItem[] | null;
    loading: boolean;
}

const shirtName = (team: string | null | undefined, name: string) => [team, name].filter(Boolean).join(' ');

export function ShirtsReport({ data, bestSellers, kitShares, loading }: ShirtsReportProps) {
    return (
        <BreakdownCard
            title="Camisas"
            loading={loading}
            views={[
                {
                    key: 'sales',
                    label: 'Vendidas',
                    description: 'Las que más se vendieron en estas fechas.',
                    empty: 'Sin ventas en estas fechas',
                    items: bestSellers && bestSellers.slice(0, SHOWN).map((item, index) => ({
                        key: `${item.name}-${item.team_name}-${index}`,
                        label: shirtName(item.team_name, item.name),
                        details: [item.season, formatLempiras(item.revenue)],
                        value: plural(item.units, 'vendida', 'vendidas'),
                        amount: item.units,
                    })),
                },
                {
                    key: 'views',
                    label: 'Vistas',
                    description: 'Las que más abren, y cuántas de esas visitas terminan en venta.',
                    empty: 'Nadie abrió una camisa en estas fechas',
                    items: data.topProducts.slice(0, SHOWN).map((item) => ({
                        key: item.slug,
                        label: shirtName(item.teamName, item.name),
                        details: [
                            item.season,
                            `${formatNumber(item.carts)} al carrito`,
                            item.unitsSold > 0 ? `${plural(item.unitsSold, 'vendida', 'vendidas')} (${item.conversionRate}%)` : item.views >= VIEWS_WORTH_CHECKING && 'Ninguna venta: revisá precio y fotos',
                        ],
                        value: plural(item.views, 'vista', 'vistas'),
                        amount: item.views,
                    })),
                },
                {
                    key: 'shares',
                    label: 'Compartidas',
                    description: 'Las que los clientes mandan a otras personas.',
                    empty: 'Nadie compartió una camisa en estas fechas',
                    items: kitShares && kitShares.map((item, index) => ({
                        key: `${item.product_name}-${item.team_name}-${index}`,
                        label: shirtName(item.team_name, item.product_name),
                        details: [item.season, item.last_shared_at && `La última, ${formatDate(item.last_shared_at, false)}`],
                        value: plural(item.count, 'vez', 'veces'),
                        amount: item.count,
                    })),
                },
            ]}
        />
    );
}

export function ChoicesReport({ data, loading }: { data: AnalyticsSummary; loading: boolean }) {
    const { sizeDemand, versionDemand = [], patchDemand, playerDemand } = data;
    const inCart = (count: number) => `${formatNumber(count)} en carrito`;
    return (
        <BreakdownCard
            title="Qué eligen"
            loading={loading}
            views={[
                {
                    key: 'sizes',
                    label: 'Tallas',
                    description: 'Lo vendido y lo que quedó en el carrito.',
                    empty: 'Sin tallas en estas fechas',
                    items: sizeDemand.map((item) => ({
                        key: item.size,
                        label: `Talla ${item.size}`,
                        details: [inCart(item.count), item.purchasedPercentage > 0 && `${item.purchasedPercentage}% de lo vendido`],
                        value: plural(item.purchasedCount, 'vendida', 'vendidas'),
                        amount: item.purchasedCount,
                    })),
                },
                {
                    key: 'versions',
                    label: 'Versión',
                    description: 'Jugador contra aficionado.',
                    empty: 'Sin versiones en estas fechas',
                    items: versionDemand.map((item) => ({
                        key: item.version,
                        label: item.version,
                        details: [inCart(item.cartCount), item.purchasedPercentage > 0 && `${item.purchasedPercentage}% de lo vendido`],
                        value: plural(item.purchasedUnits, 'vendida', 'vendidas'),
                        amount: item.purchasedUnits,
                    })),
                    note: patchDemand && `Con parche: ${patchDemand.withPatchOrderUnits} de ${patchDemand.totalOrderUnits} vendidas (${patchDemand.orderRate}%) y ${patchDemand.cartRate}% de las que están en carrito.`,
                },
                {
                    key: 'players',
                    label: 'Dorsales',
                    description: 'Los nombres y números que más piden.',
                    empty: 'Nadie pidió dorsal en estas fechas',
                    items: playerDemand.map((item) => ({
                        key: `${item.name}-${item.number}`,
                        label: [item.name, item.number].filter(Boolean).join(' '),
                        details: [inCart(item.count)],
                        value: plural(item.purchasedCount, 'vendida', 'vendidas'),
                        amount: item.purchasedCount,
                    })),
                },
            ]}
        />
    );
}

export function SearchesReport({ data, loading }: { data: AnalyticsSummary; loading: boolean }) {
    const { missedSearches, topSearches } = data;
    const toBars = (items: { term: string; count: number }[]) =>
        items.map(({ term, count }) => ({ key: term, label: term, value: plural(count, 'vez', 'veces'), amount: count }));
    const supplierList = missedSearches.map(({ term, count }, index) => `${index + 1}. ${term} (${plural(count, 'búsqueda', 'búsquedas')})`).join('\n');
    return (
        <BreakdownCard
            title="Qué buscan"
            loading={loading}
            views={[
                {
                    key: 'missed',
                    label: 'No encontraron',
                    description: 'Búsquedas que no mostraron ninguna camisa: ideas para el próximo pedido.',
                    empty: 'Todas las búsquedas encontraron algo',
                    items: toBars(missedSearches),
                    note: missedSearches.length > 0 && <CopyButton text={supplierList} label="Copiar la lista" />,
                },
                {
                    key: 'all',
                    label: 'Todas',
                    description: 'Lo que escriben en el buscador de la tienda.',
                    empty: 'Sin búsquedas en estas fechas',
                    items: toBars(topSearches),
                },
            ]}
        />
    );
}
