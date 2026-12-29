'use client';

import { useState } from 'react';
import LogoUpload from '@/components/admin/LogoUpload';
import { CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import FormSheet from '@/components/admin/ui/FormSheet';
import Switch from '@/components/admin/ui/Switch';
import useToastMessage from '@/hooks/useToastMessage';
import { slugifyName } from '@/lib/seo/catalogRoutes';
import { createClient } from '@/lib/supabase/client';
import type { CatalogItem } from '@/types/adminProduct';

interface QuickCreateModalProps {
    type: 'team' | 'brand';
    leagues?: CatalogItem[];
    onClose: () => void;
    onCreated: (item: CatalogItem) => void;
}

const DEFAULT_COUNTRY = 'Internacional';

/** Crear un equipo o una marca sin salir del producto. Lo demás se completa después en su pantalla. */
export default function QuickCreateModal({ type, leagues = [], onClose, onCreated }: QuickCreateModalProps) {
    const [supabase] = useState(createClient);
    const toast = useToastMessage();
    const [form, setForm] = useState({ name: '', logo: '', country: '', leagueId: '', isNationalTeam: false });
    const [saving, setSaving] = useState(false);
    const isTeam = type === 'team';
    const set = (patch: Partial<typeof form>) => setForm((current) => ({ ...current, ...patch }));

    const save = async () => {
        setSaving(true);
        const name = form.name.trim();
        const shared = { name, slug: slugifyName(name), logo_url: form.logo.trim() || null, active: true };
        const { data, error } = isTeam
            ? await supabase
                  .from('teams')
                  .insert({ ...shared, country: form.country.trim() || DEFAULT_COUNTRY, league_id: form.leagueId || null, is_national_team: form.isNationalTeam })
                  .select('id, name, slug, country, league_id')
                  .single()
            : await supabase
                  .from('brands')
                  .insert({ ...shared, sort_order: 0 })
                  .select('id, name, slug')
                  .single();
        setSaving(false);
        if (error || !data) {
            console.error('[crear rápido]', error);
            toast.error(`No se pudo crear ${isTeam ? 'el equipo' : 'la marca'}. Revisá que no exista ya.`);
            return;
        }
        toast.success(isTeam ? 'Equipo creado' : 'Marca creada');
        onCreated(data);
        onClose();
    };

    return (
        <FormSheet title={isTeam ? 'Nuevo equipo' : 'Nueva marca'} submitLabel="Crear" saving={saving} disabled={!form.name.trim()} onSubmit={() => void save()} onClose={onClose}>
            <Field label="Nombre">
                {(id) => <input id={id} type="text" value={form.name} onChange={(event) => set({ name: event.target.value })} placeholder={isTeam ? 'Ej: Real Madrid' : 'Ej: Puma'} className={CONTROL} />}
            </Field>
            {isTeam && (
                <>
                    <Field label="Liga" className="half">
                        {(id) => (
                            <select id={id} value={form.leagueId} onChange={(event) => set({ leagueId: event.target.value })} className={CONTROL}>
                                <option value="">Sin liga</option>
                                {leagues.map((league) => (
                                    <option key={league.id} value={league.id}>
                                        {league.name}
                                    </option>
                                ))}
                            </select>
                        )}
                    </Field>
                    <Field label="País" className="half">
                        {(id) => <input id={id} type="text" value={form.country} onChange={(event) => set({ country: event.target.value })} placeholder={DEFAULT_COUNTRY} className={CONTROL} />}
                    </Field>
                    <Switch label="Es una selección" checked={form.isNationalTeam} onChange={(isNationalTeam) => set({ isNationalTeam })} />
                </>
            )}
            <LogoUpload label={isTeam ? 'Escudo' : 'Logo'} folder={isTeam ? 'teams' : 'brands'} value={form.logo} onChange={(logo) => set({ logo })} />
        </FormSheet>
    );
}
