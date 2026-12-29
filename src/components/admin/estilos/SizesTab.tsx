'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { CONTROL } from '@/components/admin/surfaces';
import EntityList from '@/components/admin/ui/EntityList';
import Field from '@/components/admin/ui/Field';
import FormSheet from '@/components/admin/ui/FormSheet';
import IconButton from '@/components/admin/ui/IconButton';
import ListRow from '@/components/admin/ui/ListRow';
import MoneyInput from '@/components/admin/ui/MoneyInput';
import PickerSheet from '@/components/admin/ui/PickerSheet';
import Segmented from '@/components/admin/ui/Segmented';
import { ADD_BUTTON, LABEL, NOTICE, TEXT_BUTTON } from '@/components/admin/ui/styles';
import Switch from '@/components/admin/ui/Switch';
import { matchText, pageOf } from '@/lib/admin/pagedList';
import { findShoeCategory, SIZE_PRESETS, sizeKind, type SizeKind, type SizePreset } from './sizePresets';
import { AUDIENCES } from './types';
import type { EstilosManager } from './useEstilosManager';

const FILTERS: { value: SizeKind | 'all'; label: string }[] = [
    { value: 'all', label: 'Todas' },
    { value: 'clothing', label: 'Ropa' },
    { value: 'kids', label: 'Niños' },
    { value: 'shoes', label: 'Calzado' },
];
const PRESET_ITEMS = (Object.keys(SIZE_PRESETS) as SizePreset[]).map((id) => ({ id, name: SIZE_PRESETS[id].name, detail: SIZE_PRESETS[id].detail }));
const audienceLabel = (gender: string | null) => AUDIENCES.find(({ value }) => value === (gender ?? ''))?.label;

export default function SizesTab({ manager, isSuperAdmin }: { manager: EstilosManager; isSuperAdmin: boolean }) {
    const { sizes, sizeForm: form, editingSize, sizeSaving } = manager;
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState<SizeKind | 'all'>('all');
    const [page, setPage] = useState(1);
    const [choosingPreset, setChoosingPreset] = useState(false);
    const shoes = findShoeCategory(manager.categories);
    const matches = sizes.filter((size) => filter === 'all' || sizeKind(size, shoes?.id) === filter);
    const view = pageOf(matchText(matches, search, (size) => [size.label, audienceLabel(size.gender)]), page);
    const set = (patch: Partial<typeof form>) => manager.setSizeForm((current) => ({ ...current, ...patch }));
    const label = form.label.trim().toLowerCase();
    const repeated = sizes.some((size) => size.active && size.id !== editingSize?.id && size.label.trim().toLowerCase() === label);

    return (
        <>
            <EntityList
                title="Tallas"
                count={sizes.length}
                addLabel="Nueva"
                onAdd={manager.openNewSize}
                search={search}
                onSearch={setSearch}
                searchPlaceholder="Buscar talla"
                filters={
                    <>
                        <Segmented label="Tipo de talla" options={FILTERS} value={filter} onChange={(value) => setFilter(value)} />
                        <div className="mt-2 flex flex-wrap items-center gap-x-4">
                            <button type="button" onClick={() => setChoosingPreset(true)} disabled={sizeSaving} className={ADD_BUTTON}>
                                Agregar una escala completa
                            </button>
                            <button type="button" onClick={manager.handleCleanupDuplicates} disabled={sizeSaving} className={TEXT_BUTTON}>
                                Unir repetidas
                            </button>
                        </div>
                    </>
                }
                loading={manager.sizesLoading}
                page={view.page}
                totalPages={view.totalPages}
                onPageChange={setPage}
            >
                {view.rows.map((size) => (
                    <ListRow
                        key={size.id}
                        title={size.label}
                        details={[
                            !size.active && 'Oculta',
                            audienceLabel(size.gender),
                            sizeKind(size, shoes?.id) === 'shoes' && 'Calzado',
                            size.sort_order != null && `Lugar ${size.sort_order}`,
                        ]}
                        value={size.additional_cost > 0 ? `+L ${size.additional_cost}` : undefined}
                        dimmed={!size.active}
                        onOpen={() => manager.openEditSize(size)}
                        openLabel={`Editar talla ${size.label}`}
                    >
                        {isSuperAdmin && <IconButton icon={Trash2} label={`Borrar talla ${size.label}`} danger onClick={() => manager.setSizeDeleteTarget(size.id)} />}
                    </ListRow>
                ))}
            </EntityList>
            {choosingPreset && (
                <PickerSheet
                    title="Agregar una escala"
                    items={PRESET_ITEMS}
                    selected={new Set()}
                    onPick={(preset) => {
                        setChoosingPreset(false);
                        void manager.handleGeneratePreset(preset as SizePreset);
                    }}
                    onClose={() => setChoosingPreset(false)}
                />
            )}
            {manager.sizeOpen && (
                <FormSheet
                    title={editingSize ? 'Editar talla' : 'Nueva talla'}
                    submitLabel="Guardar"
                    saving={sizeSaving}
                    disabled={!label || repeated}
                    onSubmit={manager.handleSaveSize}
                    onClose={() => manager.setSizeOpen(false)}
                >
                    <Field label="Talla" hint={repeated && <span className={NOTICE}>Esa talla ya existe.</span>}>
                        {(id) => <input id={id} type="text" value={form.label} onChange={(event) => set({ label: event.target.value })} placeholder="Ej: 2XL, 8 años, 42 EU" className={CONTROL} />}
                    </Field>
                    <div className="space-y-1.5">
                        <span className={`block ${LABEL}`}>Para quién</span>
                        <Segmented label="Para quién" options={AUDIENCES} value={form.gender as (typeof AUDIENCES)[number]['value']} onChange={(gender) => set({ gender })} />
                    </div>
                    {shoes && (
                        <Switch label="Es de calzado" checked={form.category_id === shoes.id} onChange={(isShoe) => set({ category_id: isShoe ? shoes.id : '' })} />
                    )}
                    <Field label="Recargo" className="half">
                        {(id) => <MoneyInput id={id} value={Number(form.additional_cost) || 0} onChange={(cost) => set({ additional_cost: cost ? String(cost) : '' })} />}
                    </Field>
                    <Field label="Lugar en la lista" className="half">
                        {(id) => <input id={id} type="number" inputMode="numeric" min={0} value={form.sort_order} onChange={(event) => set({ sort_order: event.target.value })} className={CONTROL} />}
                    </Field>
                    <Switch label="Visible en la tienda" checked={form.active} onChange={(active) => set({ active })} />
                </FormSheet>
            )}
        </>
    );
}
