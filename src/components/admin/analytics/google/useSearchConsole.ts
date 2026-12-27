import { useCallback, useEffect, useRef, useState } from 'react';
import type { AnalyticsRange } from '@/lib/analytics/types';
import type { SearchConsoleResponse } from '@/lib/search-console/types';

/** Carga el reporte de Google solo cuando su vista está abierta. */
export function useSearchConsole(range: AnalyticsRange, enabled: boolean) {
    const [response, setResponse] = useState<SearchConsoleResponse | null>(null);
    const [loading, setLoading] = useState(false);
    const [failed, setFailed] = useState(false);
    const controllerRef = useRef<AbortController | null>(null);

    const load = useCallback(async () => {
        controllerRef.current?.abort();
        const controller = new AbortController();
        controllerRef.current = controller;
        setLoading(true);
        setFailed(false);

        try {
            const res = await fetch(`/api/admin/search-console?range=${range}`, { signal: controller.signal });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json: SearchConsoleResponse = await res.json();
            if (!controller.signal.aborted) setResponse(json);
        } catch {
            if (controller.signal.aborted) return;
            setResponse(null);
            setFailed(true);
        } finally {
            if (!controller.signal.aborted) setLoading(false);
        }
    }, [range]);

    useEffect(() => {
        if (!enabled) return;
        load();
        return () => controllerRef.current?.abort();
    }, [enabled, load]);

    return { response, loading, failed, refresh: load };
}
