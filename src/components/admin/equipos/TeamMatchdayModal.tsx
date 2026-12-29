'use client';

import type { Dispatch, SetStateAction } from 'react';
import { CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import FormSheet from '@/components/admin/ui/FormSheet';
import Switch from '@/components/admin/ui/Switch';
import type { MatchdayConfig, Team } from './types';

interface TeamMatchdayModalProps {
    team: Team;
    onClose: () => void;
    matchdayConfig: MatchdayConfig;
    setMatchdayConfig: Dispatch<SetStateAction<MatchdayConfig>>;
    allTeamsList: Team[];
    saving: boolean;
    onSave: () => Promise<void>;
}

/** Los partidos se activan solos; esto es solo para cuando uno no aparece. */
export function TeamMatchdayModal({ team, onClose, matchdayConfig: config, setMatchdayConfig, allTeamsList, saving, onSave }: TeamMatchdayModalProps) {
    const set = (patch: Partial<MatchdayConfig>) => setMatchdayConfig((current) => ({ ...current, ...patch }));
    return (
        <FormSheet title={`Partido de ${team.name}`} submitLabel="Guardar" saving={saving} onSubmit={onSave} onClose={onClose}>
            <Switch
                label="Activar a mano"
                hint="Solo si el partido no aparece solo en la tienda. Muestra la barra y enciende el cupón hasta que lo apagués o pongás «Final»."
                checked={config.is_matchday_active}
                onChange={(is_matchday_active) => set({ is_matchday_active })}
            />
            {config.is_matchday_active && (
                <>
                    <Field label="Rival">
                        {(id) => (
                            <select id={id} value={config.opponent_selection} onChange={(event) => set({ opponent_selection: event.target.value })} className={CONTROL}>
                                <option value="">Elegí el rival</option>
                                <option value="custom">Otro, lo escribo yo</option>
                                {allTeamsList
                                    .filter(({ id: other }) => other !== team.id)
                                    .map(({ id: other, name }) => (
                                        <option key={other} value={other}>{name}</option>
                                    ))}
                            </select>
                        )}
                    </Field>
                    {config.opponent_selection === 'custom' && (
                        <Field label="Nombre del rival">
                            {(id) => <input id={id} type="text" value={config.opponent_custom_name} onChange={(event) => set({ opponent_custom_name: event.target.value })} className={CONTROL} />}
                        </Field>
                    )}
                    <Field label={`Goles de ${team.name}`} className="half">
                        {(id) => <input id={id} type="number" inputMode="numeric" min="0" value={config.score_home} onChange={(event) => set({ score_home: event.target.value })} className={CONTROL} />}
                    </Field>
                    <Field label="Goles del rival" className="half">
                        {(id) => <input id={id} type="number" inputMode="numeric" min="0" value={config.score_away} onChange={(event) => set({ score_away: event.target.value })} className={CONTROL} />}
                    </Field>
                    <Field label="Cómo va">
                        {(id) => <input id={id} type="text" value={config.period} onChange={(event) => set({ period: event.target.value })} placeholder="Ej: Medio tiempo, Final" className={CONTROL} />}
                    </Field>
                </>
            )}
        </FormSheet>
    );
}
