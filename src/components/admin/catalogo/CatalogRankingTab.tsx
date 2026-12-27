'use client';

import { useCallback, useEffect, useState } from 'react';
import { Loader2, Save } from 'lucide-react';
import useToastMessage from '@/hooks/useToastMessage';
import { RANKING_VIEWS_DAYS } from '@/lib/config/catalogRanking';
import { CARD, PRIMARY } from '@/components/admin/surfaces';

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
            <p className="py-10 text-center text-sm text-neutral-400">
                No se pudo cargar el orden del catálogo. Recargá la página para intentarlo de nuevo.
            </p>
        );
    }
    if (!data) return <Loader2 className="w-6 h-6 mx-auto my-10 animate-spin text-neutral-400" aria-label="Cargando" />;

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
            <div className="pb-3.5 border-b border-white/[0.06] mb-4">
                <h2 className="text-base font-extrabold text-white">Orden del catálogo</h2>
                <p className="text-xs sm:text-sm text-neutral-400 mt-0.5">
                    «Relevancia» sube lo que más se vende, lo más visto en los últimos {RANKING_VIEWS_DAYS} días y los equipos que
                    marqués aquí. Se actualiza solo cada hora.
                </p>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
                <fieldset>
                    <legend className="text-xs font-bold text-white mb-2">Equipos con prioridad</legend>
                    <div className="grid grid-cols-2 gap-x-4">
                        {data.teams.map((team) => (
                            <label key={team.id} className="flex items-center gap-2.5 py-2 text-xs sm:text-sm text-neutral-300 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={selected.includes(team.id)}
                                    onChange={() => toggle(team.id)}
                                    className="w-4 h-4 accent-white shrink-0"
                                />
                                <span className="truncate">{team.name}</span>
                            </label>
                        ))}
                    </div>
                </fieldset>

                <div>
                    <h3 className="text-xs font-bold text-white mb-2">Así empieza hoy el catálogo</h3>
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

            <div className="mt-6 flex justify-end">
                <button type="submit" disabled={saving} className={`${PRIMARY} w-full sm:w-auto`}>
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Guardar orden
                </button>
            </div>
        </form>
    );
}
