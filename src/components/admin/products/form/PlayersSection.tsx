'use client';

import { useState } from 'react';
import useToastMessage from '@/hooks/useToastMessage';
import { INPUT } from '@/components/admin/surfaces';
import type { ProductForm } from '../useProductForm';
import FormSection from '@/components/admin/ui/FormSection';
import Switch from '@/components/admin/ui/Switch';
import { ADD_BUTTON, HINT, LABEL, TEXT_BUTTON } from '@/components/admin/ui/styles';

const CONTROL = `${INPUT} min-h-11 !text-base sm:!text-sm`;

export default function PlayersSection({ form }: { form: ProductForm }) {
    const toast = useToastMessage();
    const [name, setName] = useState('');
    const [number, setNumber] = useState('');
    const [adding, setAdding] = useState(false);
    const { formData, selectedPlayerIds } = form.draft;
    const { players, loadingPlayers, failed, addPlayer } = form.roster;

    const chosen = players.filter((player) => selectedPlayerIds.has(player.id)).length;
    const allOn = players.length > 0 && chosen === players.length;

    const summary = !formData.allows_customization
        ? 'No se personaliza'
        : selectedPlayerIds.size > 0
          ? `${selectedPlayerIds.size} ${selectedPlayerIds.size === 1 ? 'jugador' : 'jugadores'}`
          : 'Solo nombre a elección';

    const add = async () => {
        setAdding(true);
        try {
            const player = await addPlayer(name, Number(number));
            form.togglePlayer(player.id);
            setName('');
            setNumber('');
        } catch (error) {
            console.error('Error agregando jugador:', error);
            toast.error('No se pudo agregar el jugador');
        } finally {
            setAdding(false);
        }
    };

    return (
        <FormSection title="Nombre y número" summary={summary} collapsed>
            <Switch
                label="Se puede personalizar"
                hint="El cliente elige un jugador o escribe su nombre."
                checked={formData.allows_customization}
                onChange={(allows_customization) => form.setFields({ allows_customization })}
            />

            {formData.allows_customization && !formData.team_id && <p className={`${HINT} mt-3`}>Elegí un equipo para ofrecer sus jugadores.</p>}

            {formData.allows_customization && formData.team_id && (
                <div className="mt-3 border-t border-white/[0.06] pt-2">
                    <div className="flex items-center justify-between gap-3">
                        <h3 className={LABEL}>
                            Jugadores · {chosen} de {players.length}
                        </h3>
                        {players.length > 0 && (
                            <button type="button" onClick={() => form.setPlayers(allOn ? [] : players.map((p) => p.id))} className={TEXT_BUTTON}>
                                {allOn ? 'Ninguno' : 'Todos'}
                            </button>
                        )}
                    </div>
                    {loadingPlayers && <p className={HINT}>Cargando la plantilla…</p>}
                    {failed && <p className={HINT}>No se pudo cargar la plantilla. Los jugadores que ya tenía no se pierden.</p>}
                    <div className="grid grid-cols-2 gap-2">
                        {players.map((player) => {
                            const isSelected = selectedPlayerIds.has(player.id);
                            return (
                                <button
                                    key={player.id}
                                    type="button"
                                    aria-pressed={isSelected}
                                    onClick={() => form.togglePlayer(player.id)}
                                    className={`flex min-h-11 min-w-0 items-center gap-2 rounded-xl border px-3 text-left text-sm active:scale-[0.98] transition-all ${
                                        isSelected ? 'border-white/70 bg-white/10 text-white' : 'border-white/[0.08] text-neutral-500 hover:text-neutral-300'
                                    }`}
                                >
                                    <span className="w-5 shrink-0 font-mono font-bold">{player.number}</span>
                                    <span className="truncate">{player.name}</span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="mt-4 grid grid-cols-[4.5rem_minmax(0,1fr)_auto] gap-2">
                        <input
                            inputMode="numeric"
                            aria-label="Número del jugador nuevo"
                            placeholder="N.º"
                            value={number}
                            onChange={(event) => setNumber(event.target.value.replace(/\D/g, '').slice(0, 2))}
                            className={CONTROL}
                        />
                        <input
                            aria-label="Nombre del jugador nuevo"
                            placeholder="Jugador nuevo"
                            maxLength={40}
                            value={name}
                            onChange={(event) => setName(event.target.value)}
                            className={CONTROL}
                        />
                        <button type="button" onClick={() => void add()} disabled={adding || !name.trim() || !number} className={ADD_BUTTON}>
                            Agregar
                        </button>
                    </div>
                </div>
            )}
        </FormSection>
    );
}
