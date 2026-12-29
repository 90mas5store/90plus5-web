'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { formatDateKeyInStoreTz } from '@/lib/analytics/timezone';
import { currentPeriod, isValidPeriod, type Period, type PeriodUnit } from '@/lib/accounting/period';
import type { AccountingReport } from '@/lib/accounting/types';
import { ACCOUNTING_VIEWS, type AccountingView } from './views';

const UNITS: readonly PeriodUnit[] = ['day', 'week', 'month', 'year', 'custom'];

/** Período y vista viven en la dirección: al volver de un pedido la pantalla sigue donde estaba. */
export function useAccountingReport() {
    const params = useSearchParams();
    const [today] = useState(() => formatDateKeyInStoreTz(new Date()));
    const [period, setPeriod] = useState<Period>(() => {
        const saved = {
            unit: UNITS.find((unit) => unit === params.get('periodo')) ?? 'custom',
            start: params.get('desde') ?? '',
            end: params.get('hasta') ?? '',
        };
        return isValidPeriod(saved) ? saved : currentPeriod('month', today);
    });
    const [view, setView] = useState<AccountingView>(
        () => ACCOUNTING_VIEWS.find(({ value }) => value === params.get('ver'))?.value ?? 'resumen'
    );
    const [report, setReport] = useState<AccountingReport | null>(null);
    const [failed, setFailed] = useState(false);
    const [version, setVersion] = useState(0);
    const request = `${period.unit} ${period.start} ${period.end} ${version}`;
    const [answered, setAnswered] = useState('');
    const reload = useCallback(() => setVersion((current) => current + 1), []);

    useEffect(() => {
        const query = new URLSearchParams({ ver: view, periodo: period.unit, desde: period.start, hasta: period.end });
        window.history.replaceState(null, '', `?${query}`);
    }, [view, period]);

    useEffect(() => {
        // Si se cambia de mes rápido, solo cuenta la última respuesta
        const controller = new AbortController();
        const query = new URLSearchParams({ unit: period.unit, start: period.start, end: period.end });
        fetch(`/api/admin/reports/accounting?${query}`, { signal: controller.signal, cache: 'no-store' })
            .then(async (response) => {
                if (!response.ok) throw new Error(String(response.status));
                setReport(await response.json());
                setFailed(false);
                setAnswered(request);
            })
            .catch((error) => {
                if (controller.signal.aborted) return;
                console.error('[contabilidad]', error);
                setReport(null);
                setFailed(true);
                setAnswered(request);
            });
        return () => controller.abort();
    }, [period, request]);

    return { today, period, setPeriod, view, setView, report, failed, loading: answered !== request, reload };
}
