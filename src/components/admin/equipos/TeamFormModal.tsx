'use client';

import type { Dispatch, SetStateAction } from 'react';
import LogoUpload from '@/components/admin/LogoUpload';
import SeoDescriptionField from '@/components/admin/SeoDescriptionField';
import { CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import FormSheet from '@/components/admin/ui/FormSheet';
import Switch from '@/components/admin/ui/Switch';
import type { Brand, League, Team, TeamFormData } from './types';

interface TeamFormModalProps {
    onClose: () => void;
    editingTeam: Team | null;
    formData: TeamFormData;
    setFormData: Dispatch<SetStateAction<TeamFormData>>;
    leagues: League[];
    brands: Brand[];
    saving: boolean;
    onSave: () => Promise<void>;
}

export function TeamFormModal({ onClose, editingTeam, formData, setFormData, leagues, brands, saving, onSave }: TeamFormModalProps) {
    const set = (patch: Partial<TeamFormData>) => setFormData((current) => ({ ...current, ...patch }));
    return (
        <FormSheet title={editingTeam ? 'Editar equipo' : 'Nuevo equipo'} submitLabel="Guardar" saving={saving} disabled={!formData.name.trim()} onSubmit={onSave} onClose={onClose}>
            <LogoUpload value={formData.logo_url} onChange={(logo_url) => set({ logo_url })} folder="teams" />
            <Field label="Nombre">
                {(id) => <input id={id} type="text" value={formData.name} onChange={(event) => set({ name: event.target.value })} placeholder="Ej: Real Madrid" className={CONTROL} />}
            </Field>
            <Field label="Liga" className="half">
                {(id) => (
                    <select id={id} value={formData.league_id} onChange={(event) => set({ league_id: event.target.value })} className={CONTROL}>
                        <option value="">Sin liga</option>
                        {leagues.map(({ id: league, name }) => (
                            <option key={league} value={league}>{name}</option>
                        ))}
                    </select>
                )}
            </Field>
            <Field label="Marca de la camisa" className="half">
                {(id) => (
                    <select id={id} value={formData.brand_id} onChange={(event) => set({ brand_id: event.target.value })} className={CONTROL}>
                        <option value="">Sin marca</option>
                        {brands.map(({ id: brand, name }) => (
                            <option key={brand} value={brand}>{name}</option>
                        ))}
                    </select>
                )}
            </Field>
            <Field label="País">
                {(id) => <input id={id} type="text" value={formData.country} onChange={(event) => set({ country: event.target.value })} placeholder="Ej: España" className={CONTROL} />}
            </Field>
            <Switch label="Es una selección" checked={formData.is_national_team} onChange={(is_national_team) => set({ is_national_team })} />
            <Switch label="Visible en la tienda" checked={formData.active} onChange={(active) => set({ active })} />
            <Field label="Enlace" hint="Vacío se arma con el nombre.">
                {(id) => <input id={id} type="text" value={formData.slug} onChange={(event) => set({ slug: event.target.value })} placeholder="real-madrid" autoCapitalize="none" className={CONTROL} />}
            </Field>
            <SeoDescriptionField value={formData.seo_description} onChange={(seo_description) => set({ seo_description })} entityKey="equipo" slug={formData.slug} />
        </FormSheet>
    );
}
