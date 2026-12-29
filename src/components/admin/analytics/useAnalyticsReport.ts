import { useCallback, useEffect, useState } from 'react';

/** Un reporte del admin que se pide aparte: datos, si falló y cómo reintentar. */
export function useAnalyticsReport<T>(url: string) {
    const [report, setReport] = useState<T | null>(null);
    const [failed, setFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const request = new AbortController();
        fetch(url, { signal: request.signal })
            .then((res) => (res.ok ? res.json() : Promise.reject(new Error())))
            .then((data: T) => {
                setFailed(false);
                setReport(data);
            })
            .catch(() => {
                if (!request.signal.aborted) setFailed(true);
            });
        return () => request.abort();
    }, [url, attempt]);

    const retry = useCallback(() => {
        setFailed(false);
        setAttempt((current) => current + 1);
    }, []);

    return { report, failed, retry };
}
