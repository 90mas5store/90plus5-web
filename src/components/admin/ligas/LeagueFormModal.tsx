'use client';

import type { Dispatch, SetStateAction } from 'react';
import ImageUpload from '@/components/admin/ImageUpload';
import SeoDescriptionField from '@/components/admin/SeoDescriptionField';
import { CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import FormSheet from '@/components/admin/ui/FormSheet';
import { LABEL } from '@/components/admin/ui/styles';
import Switch from '@/components/admin/ui/Switch';
import type { Category, League, LeagueFormData } from './types';

interface LeagueFormModalProps {
    onClose: () => void;
    editingLeague: League | null;
    formData: LeagueFormData;
    setFormData: Dispatch<SetStateAction<LeagueFormData>>;
    categories: Category[];
    saving: boolean;
    onNameChange: (name: string) => void;
    onSave: () => Promise<void>;
}

export function LeagueFormModal({ onClose, editingLeague, formData, setFormData, categories, saving, onNameChange, onSave }: LeagueFormModalProps) {
    const set = (patch: Partial<LeagueFormData>) => setFormData((current) => ({ ...current, ...patch }));
    return (
        <FormSheet title={editingLeague ? 'Editar liga' : 'Nueva liga'} submitLabel="Guardar" saving={saving} disabled={!formData.name.trim()} onSubmit={onSave} onClose={onClose}>
            <div className="space-y-2">
                <span className={`block ${LABEL}`}>Logo</span>
                <ImageUpload value={formData.image_url} onChange={(image_url) => set({ image_url })} />
            </div>
            <Field label="Nombre">
                {(id) => <input id={id} type="text" value={formData.name} onChange={(event) => onNameChange(event.target.value)} placeholder="Ej: Champions League" className={CONTROL} />}
            </Field>
            <Field label="Categoría" className="half">
                {(id) => (
                    <select id={id} value={formData.category_id} onChange={(event) => set({ category_id: event.target.value })} className={CONTROL}>
                        <option value="">Sin categoría</option>
                        {categories.map(({ id: category, name }) => (
                            <option key={category} value={category}>{name}</option>
                        ))}
                    </select>
                )}
            </Field>
            <Field label="Lugar en la lista" className="half">
                {(id) => <input id={id} type="number" inputMode="numeric" value={formData.sort_order} onChange={(event) => set({ sort_order: parseInt(event.target.value) || 0 })} className={CONTROL} />}
            </Field>
            <Switch label="Visible en la tienda" checked={formData.active} onChange={(active) => set({ active })} />
            <Switch label="Sale en la portada" checked={formData.show_in_home} onChange={(show_in_home) => set({ show_in_home })} />
            <Field label="Temporada (opcional)">
                {(id) => <input id={id} type="text" value={formData.season} onChange={(event) => set({ season: event.target.value })} className={CONTROL} />}
            </Field>
            <Field label="Enlace" hint="Vacío se arma con el nombre.">
                {(id) => <input id={id} type="text" value={formData.slug} onChange={(event) => set({ slug: event.target.value })} placeholder="champions-league" autoCapitalize="none" className={CONTROL} />}
            </Field>
            <SeoDescriptionField value={formData.seo_description} onChange={(seo_description) => set({ seo_description })} entityKey="liga" slug={formData.slug} />
        </FormSheet>
    );
}
