import { SITE_CONFIG } from '@/lib/config/site';
import { getStoreRangeDateStrings } from './range';
import type { BestSellerItem, ShareStatItem } from './reports';
import { STORE_TIMEZONE } from './timezone';
import type { AnalyticsRange, AnalyticsSummary } from './types';

export const RANGE_LABELS: Record<AnalyticsRange, string> = {
    today: 'Hoy',
    '7d': '7 días',
    '30d': '30 días',
    all: 'Todo',
};

export interface AnalyticsExport {
    data: AnalyticsSummary;
    range: AnalyticsRange;
    bestSellers: BestSellerItem[];
    kitShares: ShareStatItem[];
}

const exportedAt = (now: Date) => now.toLocaleString('es-HN', { timeZone: STORE_TIMEZONE });

export function analyticsFileName(range: AnalyticsRange, extension: 'json' | 'csv'): string {
    return `analiticas_90plus5_${range}_${getStoreRangeDateStrings(range).endStr}.${extension}`;
}

export function analyticsJson({ data, range, bestSellers, kitShares }: AnalyticsExport, now = new Date()): string {
    const { startStr, endStr } = getStoreRangeDateStrings(range, now);
    return JSON.stringify(
        {
            meta: {
                store: SITE_CONFIG.name,
                range,
                rangeLabel: RANGE_LABELS[range],
                periodStart: startStr,
                periodEnd: endStr,
                timezone: STORE_TIMEZONE,
                exportedAtIso: now.toISOString(),
                exportedAtLocal: exportedAt(now),
            },
            kpis: {
                uniqueVisitors: data.uniqueVisitors,
                totalPageViews: data.totalPageViews,
                totalProductViews: data.totalProductViews,
                totalSearches: data.totalSearches,
                totalCarts: data.totalCarts,
                totalOrders: data.orderMetrics.totalOrders,
                conversionRate: data.conversionRate,
                cartRate: data.cartRate ?? 0,
                checkoutAbandonmentRate: data.checkoutAbandonmentRate ?? 0,
                realtimeActiveVisitors: data.realtimeActiveVisitors,
                deltas: data.deltas ?? null,
            },
            orderMetrics: data.orderMetrics,
            conversionFunnel: data.conversionFunnel,
            trends: { daily: data.viewsTrend, hourlyUtc6: data.hourlyDistribution },
            catalogAndDemand: {
                topProducts: data.topProducts,
                bestSellers,
                kitShares,
                sizeDemand: data.sizeDemand,
                versionDemand: data.versionDemand ?? [],
                patchDemand: data.patchDemand ?? null,
                playerDemand: data.playerDemand,
                topSearches: data.topSearches,
                missedSearches: data.missedSearches,
            },
            audienceAndTraffic: {
                trafficSources: data.trafficSources,
                deviceBreakdown: data.deviceBreakdown,
                shippingRegions: data.shippingRegions ?? [],
                topCountries: data.topCountries,
                topCities: data.topCities,
                matchdayMetrics: data.matchdayMetrics,
                recentEvents: data.recentEvents,
            },
        },
        null,
        2
    );
}

type Cell = string | number | null | undefined;

/** Una celda con comas o comillas no puede correr las columnas de Excel, ni un texto que escribió un cliente volverse fórmula. */
function cell(value: Cell): string {
    if (typeof value === 'number') return String(value);
    const text = value ?? '';
    const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
    return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function analyticsCsv({ data, range }: AnalyticsExport, now = new Date()): string {
    const { startStr, endStr } = getStoreRangeDateStrings(range, now);
    const { orderMetrics } = data;
    const sections: { title: string; head?: string[]; rows: Cell[][] }[] = [
        {
            title: 'Resumen',
            rows: [
                ['Visitantes', data.uniqueVisitors],
                ['Páginas vistas', data.totalPageViews],
                ['Camisas vistas', data.totalProductViews],
                ['Agregadas al carrito', data.totalCarts],
                ['Pedidos', orderMetrics.totalOrders],
                ['Vendido (L)', orderMetrics.totalRevenue],
                ['Promedio por pedido (L)', orderMetrics.averageOrderValue],
                ['Visitas que compran (%)', data.conversionRate],
                ['Visitas que agregan al carrito (%)', data.cartRate ?? 0],
                ['Empezaron a pagar y se fueron (%)', data.checkoutAbandonmentRate ?? 0],
            ],
        },
        {
            title: 'De la visita al pedido',
            head: ['Etapa', 'Visitas', '%', 'No sigue %'],
            rows: data.conversionFunnel.map((step) => [step.name, step.count, step.percentage, step.dropOffPercentage]),
        },
        {
            title: 'Camisas más vistas',
            head: ['Puesto', 'Camisa', 'Equipo', 'Temporada', 'Vistas', 'Carritos', 'Vendidas', 'Pedidos', 'Vendido (L)', 'Vistas que compran %'],
            rows: data.topProducts.map((item, index) => [index + 1, item.name, item.teamName, item.season, item.views, item.carts, item.unitsSold, item.orders, item.revenue, item.conversionRate]),
        },
        {
            title: 'Versiones',
            head: ['Versión', 'Vendidas', 'Vendidas %', 'En carrito', 'En carrito %'],
            rows: (data.versionDemand ?? []).map((item) => [item.version, item.purchasedUnits, item.purchasedPercentage, item.cartCount, item.cartPercentage]),
        },
        {
            title: 'Tallas',
            head: ['Talla', 'Vendidas', 'Vendidas %', 'En carrito', 'En carrito %'],
            rows: data.sizeDemand.map((item) => [item.size, item.purchasedCount, item.purchasedPercentage, item.count, item.percentage]),
        },
        {
            title: 'De dónde llegan',
            head: ['Canal', 'Visitas', '%', 'Pedidos', 'Visitas que compran %'],
            rows: data.trafficSources.map((item) => [item.source, item.sessions, item.percentage, item.orders, item.conversionRate]),
        },
        {
            title: 'A dónde se envía',
            head: ['Departamento', 'Municipio principal', 'Pedidos', 'Vendido (L)', '%'],
            rows: (data.shippingRegions ?? []).map((item) => [item.department, item.topMunicipality, item.orders, item.revenue, item.percentage]),
        },
        {
            title: 'Búsquedas sin resultados',
            head: ['Búsqueda', 'Veces'],
            rows: data.missedSearches.map((item) => [item.term, item.count]),
        },
    ];
    const rows: Cell[][] = [
        [`Analíticas de ${SITE_CONFIG.name}`],
        ['Período', `${RANGE_LABELS[range]} (${startStr} a ${endStr})`],
        ['Exportado', exportedAt(now)],
        ...sections.filter(({ rows: found }) => found.length > 0).flatMap(({ title, head, rows: found }) => [[], [title], ...(head ? [head] : []), ...found]),
    ];
    // La marca inicial hace que Excel muestre bien las tildes
    return `﻿${rows.map((row) => row.map(cell).join(',')).join('\n')}`;
}
