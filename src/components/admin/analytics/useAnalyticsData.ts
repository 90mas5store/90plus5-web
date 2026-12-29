'use client';

import { useCallback, useEffect, useState } from 'react';
import { getStoreRangeDateStrings } from '@/lib/analytics/range';
import type { BestSellerItem, ShareStatItem } from '@/lib/analytics/reports';
import type { AnalyticsRange, AnalyticsSummary } from '@/lib/analytics/types';
import useToastMessage from '@/hooks/useToastMessage';
import type { AnalyticsSubView } from './analyticsTabs';

const TOP_SHARES = 10;

type ShareRow = Omit<ShareStatItem, 'count' | 'last_shared_at'> & { created_at?: string };

function countShares(rows: ShareRow[]): ShareStatItem[] {
    const byShirt = new Map<string, ShareStatItem>();
    for (const { product_name, team_name = null, season = null, created_at } of rows) {
        const key = `${team_name}::${product_name}::${season}`;
        const found = byShirt.get(key) ?? { product_name, team_name, season, count: 0, last_shared_at: created_at };
        found.count += 1;
        if (created_at && (!found.last_shared_at || created_at > found.last_shared_at)) found.last_shared_at = created_at;
        byShirt.set(key, found);
    }
    return Array.from(byShirt.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, TOP_SHARES);
}

async function getJson<T>(url: string, signal: AbortSignal): Promise<T | null> {
    try {
        const response = await fetch(url, { signal });
        return response.ok ? await response.json() : null;
    } catch {
        return null;
    }
}

interface Loaded {
    /** De qué pedido es: cambiar de fechas rápido no puede dejar en pantalla la respuesta anterior. */
    key: string;
    data: AnalyticsSummary | null;
    bestSellers: BestSellerItem[] | null;
    kitShares: ShareStatItem[] | null;
}

export function useAnalyticsData() {
    const toast = useToastMessage();
    const [range, setRange] = useState<AnalyticsRange>('7d');
    const [activeView, setView] = useState<AnalyticsSubView>('overview');
    const [attempt, setAttempt] = useState(0);
    const [loaded, setLoaded] = useState<Loaded | null>(null);
    const key = `${range}:${attempt}`;

    const setActiveView = useCallback((view: AnalyticsSubView) => {
        setView(view);
        // Google publica con días de atraso: ahí «Hoy» no existe
        if (view === 'google') setRange((current) => (current === 'today' ? '7d' : current));
    }, []);

    useEffect(() => {
        const request = new AbortController();
        const { startStr, endStr } = getStoreRangeDateStrings(range);
        const dates = `startDate=${startStr}&endDate=${endStr}`;
        Promise.all([
            getJson<AnalyticsSummary>(`/api/admin/analytics/stats?range=${range}`, request.signal),
            getJson<BestSellerItem[]>(`/api/admin/reports/best-sellers?${dates}&status=all`, request.signal),
            getJson<ShareRow[]>(`/api/admin/reports/shares?${dates}`, request.signal),
        ]).then(([data, bestSellers, shares]) => {
            if (request.signal.aborted) return;
            // Sin respuesta no se dejan los números de las fechas anteriores como si fueran de estas
            setLoaded({ key, data, bestSellers, kitShares: shares && countShares(shares) });
            if (!data) toast.error('No se pudieron cargar las analíticas');
        });
        return () => request.abort();
    }, [key, range, toast]);

    const refresh = useCallback(() => setAttempt((current) => current + 1), []);
    const loading = loaded?.key !== key;

    return {
        range,
        setRange,
        activeView,
        setActiveView,
        loading,
        failed: loaded !== null && !loaded.data,
        data: loaded?.data ?? null,
        bestSellers: loaded?.bestSellers ?? null,
        kitShares: loaded?.kitShares ?? null,
        refresh,
    };
}
