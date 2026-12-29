'use client';

import { useState } from 'react';
import { Trash2, Undo2 } from 'lucide-react';
import { CARD, CONTROL } from '@/components/admin/surfaces';
import EntityList from '@/components/admin/ui/EntityList';
import Field from '@/components/admin/ui/Field';
import FormSheet from '@/components/admin/ui/FormSheet';
import IconButton from '@/components/admin/ui/IconButton';
import ListRow from '@/components/admin/ui/ListRow';
import PickerField from '@/components/admin/ui/PickerField';
import { matchText, pageOf } from '@/lib/admin/pagedList';
import type { EstilosManager } from './useEstilosManager';

/** Jugadores que el cliente puede elegir para la espalda; valen para todas las camisas del equipo. */
export default function PlayersTab({ manager, isSuperAdmin }: { manager: EstilosManager; isSuperAdmin: boolean }) {
    const { teams, selectedTeamId, players, playerForm: form, editingPlayer } = manager;
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const team = teams.find(({ id }) => id === selectedTeamId);
    const ordered = [...players.filter(({ active }) => active), ...players.filter(({ active }) => !active)];
    const view = pageOf(matchText(ordered, search, (player) => [player.name, String(player.number)]), page);
    const set = (patch: Partial<typeof form>) => manager.setPlayerForm((current) => ({ ...current, ...patch }));

    return (
        <>
            <section className={CARD}>
                <Field label="Equipo" hint="Los dorsales se comparten entre todas las camisas del equipo.">
                    {(id) => (
                        <PickerField
                            id={id}
                            title="Equipo"
                            items={teams}
                            value={selectedTeamId}
                            emptyLabel="Elegí un equipo"
                            onChange={(teamId) => {
                                manager.setSelectedTeamId(teamId);
                                setSearch('');
                                setPage(1);
                            }}
                        />
                    )}
                </Field>
            </section>
            {team && (
                <EntityList
                    title={team.name}
                    count={players.filter(({ active }) => active).length}
                    addLabel="Nuevo"
                    onAdd={() => manager.openPlayer(null)}
                    search={search}
                    onSearch={setSearch}
                    searchPlaceholder="Buscar por nombre o número"
                    loading={manager.playersLoading}
                    page={view.page}
                    totalPages={view.totalPages}
                    onPageChange={setPage}
                >
                    {view.rows.map((player) => (
                        <ListRow
                            key={player.id}
                            title={player.name}
                            details={[!player.active && 'Oculto', `Dorsal ${player.number}`]}
                            dimmed={!player.active}
                            onOpen={player.active ? () => manager.openPlayer(player) : undefined}
                            openLabel={`Editar ${player.name}`}
                        >
                            {!player.active ? (
                                <IconButton icon={Undo2} label={`Volver a mostrar ${player.name}`} onClick={() => manager.handleRestorePlayer(player.id)} />
                            ) : (
                                isSuperAdmin && <IconButton icon={Trash2} label={`Ocultar ${player.name}`} danger onClick={() => manager.setPlayerDeleteTarget(player.id)} />
                            )}
                        </ListRow>
                    ))}
                </EntityList>
            )}
            {manager.playerOpen && (
                <FormSheet
                    title={editingPlayer ? 'Editar jugador' : 'Nuevo jugador'}
                    submitLabel="Guardar"
                    saving={manager.savingPlayer}
                    disabled={!form.name.trim() || form.number === ''}
                    onSubmit={manager.handleSavePlayer}
                    onClose={() => manager.setPlayerOpen(false)}
                >
                    <Field label="Nombre">
                        {(id) => <input id={id} type="text" value={form.name} onChange={(event) => set({ name: event.target.value })} placeholder="Como va en la espalda" className={CONTROL} />}
                    </Field>
                    <Field label="Dorsal">
                        {(id) => <input id={id} type="number" inputMode="numeric" min={0} max={99} value={form.number} onChange={(event) => set({ number: event.target.value })} placeholder="10" className={CONTROL} />}
                    </Field>
                </FormSheet>
            )}
        </>
    );
}
