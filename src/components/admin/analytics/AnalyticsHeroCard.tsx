'use client';

import { CARD, SECONDARY } from '@/components/admin/surfaces';
import type { HeroCollectionRow, HeroReport, HeroShirtRow } from '@/lib/analytics/heroReport';
import type { AnalyticsRange } from '@/lib/analytics/types';
import ReportTable from './ReportTable';
import { useAnalyticsReport } from './useAnalyticsReport';

const COLLECTION_COLUMNS: Array<{ key: keyof HeroCollectionRow; label: string }> = [
    { key: 'views', label: 'La vieron' },
    { key: 'chosen', label: 'La eligieron' },
    { key: 'shirts', label: 'Tocaron una camisa' },
    { key: 'button', label: 'Tocaron el botón' },
    { key: 'carts', label: 'Agregaron al carrito después' },
];

const SHIRT_COLUMNS: Array<{ key: keyof HeroShirtRow; label: string }> = [
    { key: 'clicks', label: 'La tocaron' },
    { key: 'carts', label: 'La agregaron al carrito' },
];

/** Qué colección y qué camisa de la portada atraen más. */
export default function AnalyticsHeroCard({ range }: { range: AnalyticsRange }) {
    const { report, failed, retry } = useAnalyticsReport<HeroReport>(`/api/admin/analytics/hero?range=${range}`);

    return (
        <section className={CARD} aria-busy={!report && !failed}>
            <div className="pb-3.5 border-b border-white/[0.06]">
                <h2 className="text-sm sm:text-base font-extrabold text-white">Hero de la portada</h2>
                <p className="mt-0.5 text-xs text-neutral-400 max-w-[80ch] leading-relaxed">
                    Cada número son visitas distintas de quienes aceptaron la medición. Con pocas visitas, una sola persona mueve mucho el resultado.
                </p>
            </div>

            {failed ? (
                <div className="pt-4 flex flex-col items-start gap-3">
                    <p className="text-sm text-neutral-300">No se pudo cargar el reporte.</p>
                    <button type="button" onClick={retry} className={SECONDARY}>Reintentar</button>
                </div>
            ) : !report ? (
                <p className="pt-4 text-sm text-neutral-400">Cargando…</p>
            ) : report.collections.length === 0 ? (
                <p className="pt-4 text-sm text-neutral-400">Todavía no hay visitas medidas en estas fechas.</p>
            ) : (
                <>
                    <ReportTable
                        label="Colecciones del hero"
                        head="Colección"
                        rows={report.collections}
                        rowKey={({ id }) => id}
                        rowName={({ title }) => title}
                        columns={COLLECTION_COLUMNS.map(({ key, label }) => ({ key, label, cell: (row) => row[key] }))}
                    />
                    {report.shirts.length > 0 && (
                        <div className="mt-4">
                            <ReportTable
                                label="Camisas más tocadas del hero"
                                head="Camisa"
                                minWidthClass="min-w-0"
                                rows={report.shirts}
                                rowKey={({ id }) => id}
                                rowName={({ name }) => name}
                                columns={SHIRT_COLUMNS.map(({ key, label }) => ({ key, label, cell: (row) => row[key] }))}
                            />
                        </div>
                    )}
                </>
            )}
        </section>
    );
}
