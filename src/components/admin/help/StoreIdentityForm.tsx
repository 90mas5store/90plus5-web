'use client';

import { useState } from 'react';
import { CARD, CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import FormFooter from '@/components/admin/ui/FormFooter';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import { NOTICE } from '@/components/admin/ui/styles';
import { storeIdentitySchema, type StoreIdentity } from '@/lib/config/storeIdentity';
import { useSaveSetting } from './useSaveSetting';

const FIELDS: { id: keyof StoreIdentity; label: string; hint: string; numeric?: boolean }[] = [
    { id: 'hours', label: 'Horario de atención', hint: 'Se lee «Atendemos…»' },
    { id: 'legalName', label: 'Responsable legal', hint: 'Persona o empresa' },
    { id: 'rtn', label: 'RTN', hint: '14 dígitos', numeric: true },
    { id: 'address', label: 'Dirección para notificaciones', hint: 'Será pública' },
];

export default function StoreIdentityForm({ initial }: { initial: StoreIdentity }) {
    const [identity, setIdentity] = useState(initial);
    const { save, saving } = useSaveSetting<{ identity: StoreIdentity }>('PUT', 'Datos de la tienda guardados');
    const parsed = storeIdentitySchema.safeParse(identity);

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!parsed.success) return;
        const saved = await save(parsed.data);
        if (saved) setIdentity(saved.identity);
    };

    return (
        <form onSubmit={handleSubmit} className={CARD}>
            <SectionHeader title="Horario y datos legales" description="Salen en el pie, en Contacto y en las políticas. Lo que dejés vacío no se muestra." />
            <div className="grid gap-4 sm:grid-cols-2">
                {FIELDS.map(({ id, label, hint, numeric }) => (
                    <Field key={id} label={label} hint={hint}>
                        {(fieldId) => (
                            <input
                                id={fieldId}
                                autoComplete="off"
                                inputMode={numeric ? 'numeric' : undefined}
                                value={identity[id]}
                                onChange={(e) => setIdentity({ ...identity, [id]: e.target.value })}
                                className={CONTROL}
                            />
                        )}
                    </Field>
                ))}
            </div>
            <div className="mt-5">
                <FormFooter saving={saving} disabled={!parsed.success} submitLabel="Guardar datos">
                    {!parsed.success && <p role="alert" className={NOTICE}>{parsed.error.issues[0]?.message}</p>}
                </FormFooter>
            </div>
        </form>
    );
}
