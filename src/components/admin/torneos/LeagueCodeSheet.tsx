'use client';

import { useState } from 'react';
import { CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import FormSheet from '@/components/admin/ui/FormSheet';
import { ADD_BUTTON, HINT, NOTICE } from '@/components/admin/ui/styles';
import { LEAGUE_CATEGORIES, type LeagueCategory } from '@/lib/config/leagueCategories';
import type { LeagueDefinition } from '@/lib/matchdayLeagues';

interface LeagueCodeSheetProps {
    isFollowed: (slug: string) => boolean;
    onAdd: (league: LeagueDefinition) => void;
    onClose: () => void;
}

interface Check {
    valid: boolean;
    name?: string;
    message?: string;
    eventsCount?: number;
}

const NO_ANSWER: Check = { valid: false, message: 'No se pudo consultar a ESPN. Probá de nuevo.' };

/** Para un torneo que no sale en el buscador: se agrega con el código que usa ESPN. */
export default function LeagueCodeSheet({ isFollowed, onAdd, onClose }: LeagueCodeSheetProps) {
    const [league, setLeague] = useState<LeagueDefinition>({ slug: '', name: '', category: 'Personalizados', country: '' });
    const [check, setCheck] = useState<Check | null>(null);
    const [isChecking, setIsChecking] = useState(false);
    const set = (patch: Partial<LeagueDefinition>) => setLeague((prev) => ({ ...prev, ...patch }));
    const isRepeated = isFollowed(league.slug);

    const test = async () => {
        setIsChecking(true);
        try {
            const res = await fetch(`/api/admin/settings/torneos?testSlug=${encodeURIComponent(league.slug)}`);
            const answer: Check = res.ok ? await res.json() : NO_ANSWER;
            setCheck(answer);
            if (answer.valid && !league.name.trim()) set({ name: answer.name ?? '' });
        } catch {
            setCheck(NO_ANSWER);
        } finally {
            setIsChecking(false);
        }
    };

    return (
        <FormSheet
            title="Agregar con código"
            submitLabel="Agregar torneo"
            disabled={!league.slug || !league.name.trim() || isRepeated}
            onSubmit={() => onAdd({ ...league, name: league.name.trim(), country: league.country?.trim() || undefined })}
            onClose={onClose}
        >
            <Field label="Código en ESPN" hint="Es lo que sale en la dirección de ESPN, por ejemplo arg.copa.">
                {(id) => (
                    <div className="flex gap-2">
                        <input
                            id={id}
                            value={league.slug}
                            autoCapitalize="none"
                            onChange={(event) => {
                                set({ slug: event.target.value.toLowerCase().replace(/\s+/g, '') });
                                setCheck(null);
                            }}
                            className={CONTROL}
                        />
                        <button type="button" onClick={test} disabled={isChecking || !league.slug} className={ADD_BUTTON}>
                            {isChecking ? 'Probando…' : 'Probar'}
                        </button>
                    </div>
                )}
            </Field>
            {isRepeated && <p className={NOTICE}>Ese torneo ya está en la lista.</p>}
            {check && (
                <p role="status" className={check.valid ? HINT : NOTICE}>
                    {check.valid ? `ESPN lo reconoce: ${check.name} · ${check.eventsCount ?? 0} partidos hoy` : check.message}
                </p>
            )}
            <Field label="Nombre en la tienda">
                {(id) => <input id={id} value={league.name} onChange={(event) => set({ name: event.target.value })} className={CONTROL} />}
            </Field>
            <Field label="Tipo" className="half">
                {(id) => (
                    <select id={id} value={league.category} onChange={(event) => set({ category: event.target.value as LeagueCategory })} className={CONTROL}>
                        {LEAGUE_CATEGORIES.map((category) => (
                            <option key={category}>{category}</option>
                        ))}
                    </select>
                )}
            </Field>
            <Field label="País (opcional)" className="half">
                {(id) => <input id={id} value={league.country ?? ''} onChange={(event) => set({ country: event.target.value })} className={CONTROL} />}
            </Field>
        </FormSheet>
    );
}
