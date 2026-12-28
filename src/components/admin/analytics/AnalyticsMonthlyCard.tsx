'use client';

import { useCallback, useEffect, useState } from 'react';
import MonthlyTable from '@/components/admin/analytics/MonthlyTable';
import { CARD, SECONDARY } from '@/components/admin/surfaces';
import type { MatchdayRow } from '@/lib/analytics/matchdayReport';
import type { MonthlyRow } from '@/lib/analytics/monthlyFunnel';

const percent = (part: number, whole: number) => `${Math.round((part / whole) * 100)}%`;

const MATCHDAY_COLUMNS: Array<{ key: keyof MatchdayRow; label: string }> = [
    { key: 'homeViews', label: 'Lo vieron en la portada' },
    { key: 'productViews', label: 'Lo vieron en una camisa' },
    { key: 'clicks', label: 'Lo tocaron' },
    { key: 'carts', label: 'Agregaron al carrito después' },
    { key: 'couponOrders', label: 'Pedidos con el cupón' },
];

/** Cada columna, y contra cuál se compara. */
const STAGES: Array<{ key: keyof MonthlyRow; label: string; of?: keyof MonthlyRow; measured?: boolean }> = [
    { key: 'visits', label: 'Visitas', measured: true },
    { key: 'productViews', label: 'Vieron un producto', of: 'visits', measured: true },
    { key: 'carts', label: 'Agregaron al carrito', of: 'productViews', measured: true },
    { key: 'checkouts', label: 'Empezaron a pagar', of: 'carts', measured: true },
    { key: 'orders', label: 'Pedidos' },
    { key: 'repeatBuyers', label: 'Volvieron a comprar', of: 'buyers' },
];

export default function AnalyticsMonthlyCard() {
    const [report, setReport] = useState<{ months: MonthlyRow[]; matchday: MatchdayRow[] } | null>(null);
    const [failed, setFailed] = useState(false);

    const load = useCallback(async () => {
        setFailed(false);
        try {
            const res = await fetch('/api/admin/analytics/monthly');
            if (!res.ok) throw new Error();
            setReport(await res.json());
        } catch {
            setFailed(true);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    return (
        <section className={CARD} aria-busy={!report && !failed}>
            <div className="pb-3.5 border-b border-white/[0.06]">
                <h2 className="text-sm sm:text-base font-extrabold text-white">Embudo y recompra, mes a mes</h2>
                <p className="mt-0.5 text-xs text-neutral-400 max-w-[80ch] leading-relaxed">
                    El porcentaje compara con la etapa anterior; en la última columna, con los compradores del mes.
                </p>
            </div>

            {failed ? (
                <div className="pt-4 flex flex-col items-start gap-3">
                    <p className="text-sm text-neutral-300">No se pudo cargar el tablero.</p>
                    <button type="button" onClick={load} className={SECONDARY}>Reintentar</button>
                </div>
            ) : !report ? (
                <p className="pt-4 text-sm text-neutral-400">Cargando…</p>
            ) : (
                <MonthlyTable
                    label="Embudo por mes"
                    rows={report.months}
                    columns={STAGES.map(({ key, label, of, measured }) => ({
                        key,
                        label,
                        cell: (row) => (
                            <>
                                {/* Un mes sin ninguna visita es un mes sin medición, no un cero */}
                                {measured && row.visits === 0 ? '–' : row[key]}
                                {of && Number(row[of]) > 0 && (
                                    <span className="block text-xs text-neutral-400">{percent(Number(row[key]), Number(row[of]))}</span>
                                )}
                            </>
                        ),
                    }))}
                />
            )}

            {report && (
                <div className="mt-6 border-t border-white/[0.06] pt-5">
                    <h2 className="text-sm sm:text-base font-extrabold text-white">Matchday, mes a mes</h2>
                    <p className="mt-0.5 text-xs text-neutral-400 max-w-[80ch] leading-relaxed">
                        Visitas que vieron un partido, y qué hicieron después. Si pasan dos meses sin carritos ni pedidos, conviene quitarlo.
                    </p>
                    <MonthlyTable
                        label="Matchday por mes"
                        rows={report.matchday}
                        columns={MATCHDAY_COLUMNS.map(({ key, label }) => ({ key, label, cell: (row) => row[key] }))}
                    />
                </div>
            )}

            <p className="mt-4 pt-3.5 border-t border-white/[0.06] text-xs text-neutral-400 leading-relaxed max-w-[80ch]">
                Las visitas solo incluyen a quienes aceptaron la medición; los pedidos se cuentan todos, también los de WhatsApp. Por eso no se
                comparan entre sí. Con pocos pedidos al mes, un solo cliente mueve mucho el porcentaje.
            </p>
        </section>
    );
}
