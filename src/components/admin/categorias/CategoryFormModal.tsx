'use client';

import type { Dispatch, SetStateAction } from 'react';
import ImageUpload from '@/components/admin/ImageUpload';
import SeoDescriptionField from '@/components/admin/SeoDescriptionField';
import { CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import FormSheet from '@/components/admin/ui/FormSheet';
import { LABEL } from '@/components/admin/ui/styles';
import Switch from '@/components/admin/ui/Switch';
import type { Category, CategoryFormData } from './types';

interface CategoryFormModalProps {
    onClose: () => void;
    editingCategory: Category | null;
    formData: CategoryFormData;
    setFormData: Dispatch<SetStateAction<CategoryFormData>>;
    saving: boolean;
    onNameChange: (name: string) => void;
    onSave: () => Promise<void>;
}

export function CategoryFormModal({ onClose, editingCategory, formData, setFormData, saving, onNameChange, onSave }: CategoryFormModalProps) {
    const set = (patch: Partial<CategoryFormData>) => setFormData((current) => ({ ...current, ...patch }));
    return (
        <FormSheet title={editingCategory ? 'Editar categoría' : 'Nueva categoría'} submitLabel="Guardar" saving={saving} disabled={!formData.name.trim()} onSubmit={onSave} onClose={onClose}>
            <div className="space-y-2">
                <span className={`block ${LABEL}`}>Imagen</span>
                <ImageUpload value={formData.icon_url} onChange={(icon_url) => set({ icon_url })} />
            </div>
            <Field label="Nombre">
                {(id) => <input id={id} type="text" value={formData.name} onChange={(event) => onNameChange(event.target.value)} placeholder="Ej: Retro" className={CONTROL} />}
            </Field>
            <Field label="Lugar en la lista">
                {(id) => <input id={id} type="number" inputMode="numeric" value={formData.order_index} onChange={(event) => set({ order_index: parseInt(event.target.value) || 0 })} className={CONTROL} />}
            </Field>
            <Switch label="Visible en la tienda" checked={formData.active} onChange={(active) => set({ active })} />
            <Field label="Enlace" hint="Vacío se arma con el nombre.">
                {(id) => <input id={id} type="text" value={formData.slug} onChange={(event) => set({ slug: event.target.value })} placeholder="retro" autoCapitalize="none" className={CONTROL} />}
            </Field>
            <SeoDescriptionField value={formData.seo_description} onChange={(seo_description) => set({ seo_description })} entityKey="categoria" slug={formData.slug} />
        </FormSheet>
    );
}
