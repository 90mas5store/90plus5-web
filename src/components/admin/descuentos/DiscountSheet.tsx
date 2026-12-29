'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import FormSheet from '@/components/admin/ui/FormSheet';
import IconButton from '@/components/admin/ui/IconButton';
import Switch from '@/components/admin/ui/Switch';
import { ADD_BUTTON } from '@/components/admin/ui/styles';
import ScopeField from './ScopeField';
import { randomCode, type DiscountForm } from './types';
import { useScopeOptions } from './useScopeOptions';

interface DiscountSheetProps {
    initial: DiscountForm;
    saving: boolean;
    onSave: (form: DiscountForm) => void;
    onDelete: () => void;
    onClose: () => void;
}

export default function DiscountSheet({ initial, saving, onSave, onDelete, onClose }: DiscountSheetProps) {
    const [form, setForm] = useState(initial);
    const options = useScopeOptions();
    const set = (change: Partial<DiscountForm>) => setForm((prev) => ({ ...prev, ...change }));
    const percent = Number(form.discount_pct);

    return (
        <FormSheet
            title={form.id ? 'Editar cupón' : 'Nuevo cupón'}
            submitLabel={form.id ? 'Guardar' : 'Crear cupón'}
            saving={saving}
            disabled={!form.code.trim() || !(percent >= 1 && percent <= 100)}
            onSubmit={() => onSave(form)}
            onClose={onClose}
            secondary={form.id && <IconButton danger icon={Trash2} label="Borrar cupón" onClick={onDelete} />}
        >
            <Field label="Código">
                {(id) => (
                    <div className="flex gap-2">
                        <input id={id} autoComplete="off" value={form.code} onChange={(event) => set({ code: event.target.value.toUpperCase() })} className={`${CONTROL} font-mono`} />
                        <button type="button" onClick={() => set({ code: randomCode() })} className={`${ADD_BUTTON} shrink-0`}>
                            Inventar uno
                        </button>
                    </div>
                )}
            </Field>
            <Field label="Descuento (%)" className="half">
                {(id) => <input id={id} type="number" inputMode="decimal" min={1} max={100} value={form.discount_pct} onChange={(event) => set({ discount_pct: event.target.value })} className={CONTROL} />}
            </Field>
            <Field label="Usos máximos" className="half">
                {(id) => <input id={id} type="number" inputMode="numeric" min={1} value={form.max_uses} onChange={(event) => set({ max_uses: event.target.value })} placeholder="Sin límite" className={CONTROL} />}
            </Field>
            <Field label="Vence" hint="Vacío, no vence.">
                {(id) => <input id={id} type="datetime-local" value={form.expires_at} onChange={(event) => set({ expires_at: event.target.value })} className={CONTROL} />}
            </Field>
            <Field label="Para qué es" hint="Solo lo ves vos.">
                {(id) => <input id={id} value={form.description} onChange={(event) => set({ description: event.target.value })} className={CONTROL} />}
            </Field>
            <ScopeField label="Categorías" allLabel="Todas" items={options.categories} value={form.category_ids} onChange={(category_ids) => set({ category_ids })} />
            <ScopeField label="Ligas" allLabel="Todas" items={options.leagues} value={form.league_ids} onChange={(league_ids) => set({ league_ids })} />
            <ScopeField label="Equipos" allLabel="Todos" items={options.teams} value={form.team_ids} onChange={(team_ids) => set({ team_ids })} />
            <Switch label="Se puede usar" checked={form.active} onChange={(active) => set({ active })} />
        </FormSheet>
    );
}
