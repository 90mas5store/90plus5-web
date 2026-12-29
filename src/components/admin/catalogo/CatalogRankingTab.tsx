'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import useToastMessage from '@/hooks/useToastMessage';
import { RANKING_VIEWS_DAYS } from '@/lib/config/catalogRanking';
import { CARD, PRIMARY } from '@/components/admin/surfaces';
import IconButton from '@/components/admin/ui/IconButton';
import ListRow from '@/components/admin/ui/ListRow';
import { ListEmpty, ListLoading } from '@/components/admin/ui/ListState';
import PickerSheet from '@/components/admin/ui/PickerSheet';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import { ADD_BUTTON, LABEL } from '@/components/admin/ui/styles';

interface RankingData {
    priorityTeamIds: string[];
    teams: { id: string; name: string }[];
    preview: { id: string; name: string; season: string | null; team: string | null }[];
}

/** Equipos prioritarios del orden "Relevancia" y cómo queda el inicio del catálogo. */
export default function CatalogRankingTab() {
    const toast = useToastMessage();
    const [data, setData] = useState<RankingData | null>(null);
    const [selected, setSelected] = useState<string[]>([]);
    const [loadError, setLoadError] = useState(false);
    const [saving, setSaving] = useState(false);
    const [picking, setPicking] = useState(false);

    const load = useCallback(async () => {
        const res = await fetch('/api/admin/catalog/ranking');
        if (!res.ok) throw new Error();
        const loaded = (await res.json()) as RankingData;
        setData(loaded);
        setSelected(loaded.priorityTeamIds);
    }, []);

    useEffect(() => {
        load().catch(() => setLoadError(true));
    }, [load]);

    if (loadError) {
        return (
            <section className={CARD}>
                <ListEmpty title="No se pudo cargar el orden">Recargá la página para intentarlo de nuevo.</ListEmpty>
            </section>
        );
    }
    if (!data) return <section className={CARD}><ListLoading label="Cargando el orden" /></section>;

    const priority = selected.map((id) => data.teams.find((team) => team.id === id)).filter(Boolean);
    const toggle = (id: string) =>
        setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));

    const handleSave = async (event: React.FormEvent) => {
        event.preventDefault();
        setSaving(true);
        try {
            const res = await fetch('/api/admin/catalog/ranking', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ priorityTeamIds: selected }),
            });
            if (!res.ok) throw new Error((await res.json()).error);
            toast.success('Orden del catálogo guardado');
            await load().catch(() => undefined);
        } catch (error) {
            toast.error((error instanceof Error && error.message) || 'No se pudo guardar el orden');
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={handleSave} className={CARD}>
            <SectionHeader
                title="Orden del catálogo"
                description={`«Relevancia» sube lo que más se vende, lo más visto en los últimos ${RANKING_VIEWS_DAYS} días y los equipos que marqués aquí. Se actualiza solo cada hora.`}
            />

            <div className="grid lg:grid-cols-2 gap-6">
                <div>
                    <h3 className={LABEL}>Equipos con prioridad</h3>
                    <ul className="mt-1 divide-y divide-white/[0.06]">
                        {priority.map(({ id, name }) => (
                            <ListRow key={id} title={name}>
                                <IconButton icon={X} label={`Quitar ${name}`} onClick={() => toggle(id)} />
                            </ListRow>
                        ))}
                    </ul>
                    <button type="button" onClick={() => setPicking(true)} className={`${ADD_BUTTON} mt-2 w-full`}>
                        <Plus aria-hidden className="h-4 w-4" />
                        Agregar equipos
                    </button>
                </div>

                <div>
                    <h3 className={`${LABEL} mb-1`}>Así empieza hoy el catálogo</h3>
                    <ol className="divide-y divide-white/[0.06] text-xs sm:text-sm">
                        {data.preview.map((item, index) => (
                            <li key={item.id} className="flex gap-3 py-2 text-white">
                                <span className="w-5 shrink-0 text-right font-mono text-neutral-500">{index + 1}</span>
                                <span className="min-w-0">
                                    {[item.team, item.name].filter(Boolean).join(' ')}
                                    {item.season && <span className="text-neutral-400"> · {item.season}</span>}
                                </span>
                            </li>
                        ))}
                    </ol>
                </div>
            </div>

            <button type="submit" disabled={saving} className={`${PRIMARY} mt-6 min-h-11 w-full sm:w-auto`}>
                {saving ? 'Guardando…' : 'Guardar orden'}
            </button>
            {picking && (
                <PickerSheet title="Equipos con prioridad" items={data.teams} selected={new Set(selected)} multiple onPick={toggle} onClose={() => setPicking(false)} />
            )}
        </form>
    );
}
