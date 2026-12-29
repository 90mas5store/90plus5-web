'use client';

import { useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { CONTROL } from '@/components/admin/surfaces';
import EntityList from '@/components/admin/ui/EntityList';
import Field from '@/components/admin/ui/Field';
import FormSheet from '@/components/admin/ui/FormSheet';
import IconButton from '@/components/admin/ui/IconButton';
import ListRow from '@/components/admin/ui/ListRow';
import Switch from '@/components/admin/ui/Switch';
import { matchText, pageOf } from '@/lib/admin/pagedList';
import type { EstilosManager } from './useEstilosManager';

export default function PatchesTab({ manager, isSuperAdmin }: { manager: EstilosManager; isSuperAdmin: boolean }) {
    const { patches, leagues, categories, patchForm: form, editingPatch } = manager;
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const nameOf = useMemo(() => new Map([...leagues, ...categories].map(({ id, name }) => [id, name])), [leagues, categories]);
    const view = pageOf(matchText(patches, search, (patch) => [patch.name, nameOf.get(patch.competition_id ?? '')]), page);
    const set = (patch: Partial<typeof form>) => manager.setPatchForm((current) => ({ ...current, ...patch }));

    return (
        <>
            <EntityList
                title="Parches"
                count={patches.length}
                addLabel="Nuevo"
                onAdd={manager.openNewPatch}
                search={search}
                onSearch={setSearch}
                searchPlaceholder="Buscar por parche o liga"
                loading={manager.patchesLoading}
                page={view.page}
                totalPages={view.totalPages}
                onPageChange={setPage}
            >
                {view.rows.map((patch) => (
                    <ListRow
                        key={patch.id}
                        title={patch.name}
                        details={[!patch.active && 'Oculto', nameOf.get(patch.competition_id ?? '') ?? 'Todas las ligas', nameOf.get(patch.category_id ?? '')]}
                        dimmed={!patch.active}
                        onOpen={() => manager.openEditPatch(patch)}
                        openLabel={`Editar ${patch.name}`}
                    >
                        {isSuperAdmin && <IconButton icon={Trash2} label={`Borrar ${patch.name}`} danger onClick={() => manager.setPatchDeleteTarget(patch.id)} />}
                    </ListRow>
                ))}
            </EntityList>
            {manager.patchOpen && (
                <FormSheet
                    title={editingPatch ? 'Editar parche' : 'Nuevo parche'}
                    submitLabel="Guardar"
                    saving={manager.patchSaving}
                    disabled={!form.name.trim()}
                    onSubmit={manager.handleSavePatch}
                    onClose={() => manager.setPatchOpen(false)}
                >
                    <Field label="Nombre">
                        {(id) => <input id={id} type="text" value={form.name} onChange={(event) => set({ name: event.target.value })} placeholder="Ej: Champions League" className={CONTROL} />}
                    </Field>
                    <Field label="Liga" hint="Se sugiere solo en las camisas que juegan esa liga.">
                        {(id) => (
                            <select id={id} value={form.competition_id} onChange={(event) => set({ competition_id: event.target.value })} className={CONTROL}>
                                <option value="">Todas las ligas</option>
                                {leagues.map((league) => (
                                    <option key={league.id} value={league.id}>{league.name}</option>
                                ))}
                            </select>
                        )}
                    </Field>
                    <Field label="Categoría">
                        {(id) => (
                            <select id={id} value={form.category_id} onChange={(event) => set({ category_id: event.target.value })} className={CONTROL}>
                                <option value="">Todas las categorías</option>
                                {categories.map((category) => (
                                    <option key={category.id} value={category.id}>{category.name}</option>
                                ))}
                            </select>
                        )}
                    </Field>
                    <Switch label="Visible en la tienda" checked={form.active} onChange={(active) => set({ active })} />
                </FormSheet>
            )}
        </>
    );
}
