'use client';

import type { Dispatch, SetStateAction } from 'react';
import LogoUpload from '@/components/admin/LogoUpload';
import SeoDescriptionField from '@/components/admin/SeoDescriptionField';
import { CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import FormSheet from '@/components/admin/ui/FormSheet';
import Switch from '@/components/admin/ui/Switch';
import type { Brand, BrandFormData } from './types';

interface BrandFormModalProps {
    onClose: () => void;
    editingBrand: Brand | null;
    formData: BrandFormData;
    setFormData: Dispatch<SetStateAction<BrandFormData>>;
    saving: boolean;
    onNameChange: (name: string) => void;
    onSave: () => Promise<void>;
}

export function BrandFormModal({ onClose, editingBrand, formData, setFormData, saving, onNameChange, onSave }: BrandFormModalProps) {
    const set = (patch: Partial<BrandFormData>) => setFormData((current) => ({ ...current, ...patch }));
    return (
        <FormSheet title={editingBrand ? 'Editar marca' : 'Nueva marca'} submitLabel="Guardar" saving={saving} disabled={!formData.name.trim()} onSubmit={onSave} onClose={onClose}>
            <LogoUpload value={formData.logo_url} onChange={(logo_url) => set({ logo_url })} folder="brands" label="Logo" />
            <Field label="Nombre">
                {(id) => <input id={id} type="text" value={formData.name} onChange={(event) => onNameChange(event.target.value)} placeholder="Ej: Puma" className={CONTROL} />}
            </Field>
            <Field label="Lugar en la lista">
                {(id) => <input id={id} type="number" inputMode="numeric" value={formData.sort_order} onChange={(event) => set({ sort_order: parseInt(event.target.value) || 0 })} className={CONTROL} />}
            </Field>
            <Switch label="Visible en la tienda" checked={formData.active} onChange={(active) => set({ active })} />
            <Field label="Enlace" hint="Vacío se arma con el nombre.">
                {(id) => <input id={id} type="text" value={formData.slug} onChange={(event) => set({ slug: event.target.value })} placeholder="puma" autoCapitalize="none" className={CONTROL} />}
            </Field>
            <SeoDescriptionField value={formData.seo_description} onChange={(seo_description) => set({ seo_description })} entityKey="marca" slug={formData.slug} />
        </FormSheet>
    );
}
