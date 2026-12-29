'use client';

import { CARD } from '@/components/admin/surfaces';
import { ListEmpty, ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import type { HeroCollectionRow, HeroReport } from '@/lib/analytics/heroReport';
import type { AnalyticsRange } from '@/lib/analytics/types';
import Bars from './Bars';
import { plural } from './numbers';
import ReportRows from './ReportRows';
import { useAdminReport } from '@/hooks/useAdminReport';

const COLLECTION_COLUMNS: Array<{ key: keyof HeroCollectionRow; label: string }> = [
    { key: 'views', label: 'La vieron' },
    { key: 'chosen', label: 'La eligieron' },
    { key: 'shirts', label: 'Tocaron una camisa' },
    { key: 'button', label: 'Tocaron el botón' },
    { key: 'carts', label: 'Al carrito después' },
];

/** Qué colección y qué camisa de la portada atraen más. */
export default function AnalyticsHeroCard({ range }: { range: AnalyticsRange }) {
    const { report, failed, retry } = useAdminReport<HeroReport>(`/api/admin/analytics/hero?range=${range}`);
    return (
        <section className={CARD}>
            <SectionHeader title="Portada" description="Visitas que aceptaron la medición. Con pocas, una sola persona mueve mucho el resultado." />
            {failed ? (
                <LoadFailed onRetry={retry} />
            ) : !report ? (
                <ListLoading label="Cargando portada" />
            ) : report.collections.length === 0 ? (
                <ListEmpty title="Sin visitas medidas en estas fechas" />
            ) : (
                <>
                    <ReportRows
                        label="Colecciones de la portada"
                        rows={report.collections}
                        rowKey={({ id }) => id}
                        rowName={({ title }) => title}
                        columns={COLLECTION_COLUMNS.map(({ key, label }) => ({ key, label, cell: (row) => row[key] }))}
                    />
                    {report.shirts.length > 0 && (
                        <div className="border-t border-white/[0.06] pt-4">
                            <h3 className="mb-3 text-sm font-bold text-white">Camisas más tocadas</h3>
                            <Bars
                                items={report.shirts.map(({ id, name, clicks, carts }) => ({
                                    key: id,
                                    label: name,
                                    details: [carts > 0 && `${carts} al carrito`],
                                    value: plural(clicks, 'toque', 'toques'),
                                    amount: clicks,
                                }))}
                            />
                        </div>
                    )}
                </>
            )}
        </section>
    );
}
