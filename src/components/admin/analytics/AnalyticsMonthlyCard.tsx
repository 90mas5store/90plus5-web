'use client';

import { useCallback, useEffect, useState } from 'react';
import { CARD, SECONDARY } from '@/components/admin/surfaces';
import type { MonthlyRow } from '@/lib/analytics/monthlyFunnel';

const monthName = (key: string) => {
    const name = new Intl.DateTimeFormat('es-HN', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${key}-01T00:00:00Z`));
    return name.charAt(0).toUpperCase() + name.slice(1);
};
const percent = (part: number, whole: number) => `${Math.round((part / whole) * 100)}%`;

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
    const [rows, setRows] = useState<MonthlyRow[] | null>(null);
    const [failed, setFailed] = useState(false);

    const load = useCallback(async () => {
        setFailed(false);
        try {
            const res = await fetch('/api/admin/analytics/monthly');
            if (!res.ok) throw new Error();
            setRows((await res.json()).months);
        } catch {
            setFailed(true);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    return (
        <section className={CARD} aria-busy={!rows && !failed}>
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
            ) : !rows ? (
                <p className="pt-4 text-sm text-neutral-400">Cargando…</p>
            ) : (
                <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0" tabIndex={0} role="region" aria-label="Tabla mensual">
                    <table className="w-full min-w-[680px] text-sm">
                        <thead>
                            <tr className="text-left text-xs text-neutral-400">
                                <th scope="col" className="py-3 pr-4 font-semibold">Mes</th>
                                {STAGES.map(({ key, label }) => (
                                    <th key={key} scope="col" className="py-3 px-2 text-right font-semibold align-bottom">{label}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                            {rows.map((row) => (
                                <tr key={row.month}>
                                    <th scope="row" className="py-3 pr-4 text-left font-bold text-white whitespace-nowrap">{monthName(row.month)}</th>
                                    {STAGES.map(({ key, of, measured }) => (
                                        <td key={key} className="py-3 px-2 text-right tabular-nums text-white">
                                            {/* Un mes sin ninguna visita es un mes sin medición, no un cero */}
                                            {measured && row.visits === 0 ? '–' : row[key]}
                                            {of && Number(row[of]) > 0 && (
                                                <span className="block text-xs text-neutral-400">{percent(Number(row[key]), Number(row[of]))}</span>
                                            )}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <p className="mt-4 pt-3.5 border-t border-white/[0.06] text-xs text-neutral-400 leading-relaxed max-w-[80ch]">
                Las visitas solo incluyen a quienes aceptaron la medición; los pedidos se cuentan todos, también los de WhatsApp. Por eso no se
                comparan entre sí. Con pocos pedidos al mes, un solo cliente mueve mucho el porcentaje.
            </p>
        </section>
    );
}
