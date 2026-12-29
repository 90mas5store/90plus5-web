'use client';

import { useState, type ReactNode } from 'react';
import { CARD } from '@/components/admin/surfaces';
import { ListEmpty, ListLoading } from '@/components/admin/ui/ListState';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import Segmented from '@/components/admin/ui/Segmented';
import { HINT } from '@/components/admin/ui/styles';
import Bars, { type BarItem } from './Bars';

export interface BreakdownView {
    key: string;
    label: string;
    description: string;
    /** `null` cuando no se pudo cargar: no es lo mismo que cero. */
    items: BarItem[] | null;
    empty: string;
    note?: ReactNode;
}

interface BreakdownCardProps {
    title: string;
    views: BreakdownView[];
    loading: boolean;
}

/** Tarjeta de reporte con dos o tres formas de ver lo mismo. */
export default function BreakdownCard({ title, views, loading }: BreakdownCardProps) {
    const [active, setActive] = useState(views[0].key);
    const view = views.find(({ key }) => key === active) ?? views[0];
    return (
        <section className={CARD}>
            <SectionHeader title={title} description={view.description} />
            <Segmented label={title} options={views.map(({ key, label }) => ({ value: key, label }))} value={view.key} onChange={setActive} className="mb-4" />
            {loading ? (
                <ListLoading label={`Cargando ${title}`} />
            ) : !view.items ? (
                <ListEmpty title="No se pudo cargar">Tocá «Actualizar» para probar de nuevo.</ListEmpty>
            ) : view.items.length === 0 ? (
                <ListEmpty title={view.empty} />
            ) : (
                <Bars key={view.key} items={view.items} />
            )}
            {!loading && view.note && <div className={`${HINT} mt-3 border-t border-white/[0.06] pt-3`}>{view.note}</div>}
        </section>
    );
}
