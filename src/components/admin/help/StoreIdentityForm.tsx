'use client';

import { useState } from 'react';
import { Loader2, Save } from 'lucide-react';
import { CARD, INPUT, SECONDARY } from '@/components/admin/surfaces';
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
            <div className="pb-3.5 border-b border-white/[0.06] mb-4">
                <h2 className="text-base font-extrabold text-white">Horario y datos legales</h2>
                <p className="text-xs sm:text-sm text-neutral-400 mt-0.5">
                    Aparecen en el pie, en Contacto y en las políticas. Lo que dejés vacío no se muestra.
                </p>
            </div>
            <div className="grid md:grid-cols-2 gap-5">
                {FIELDS.map(({ id, label, hint, numeric }) => (
                    <div key={id}>
                        <label htmlFor={`identity-${id}`} className="block text-xs font-bold text-white mb-1.5">
                            {label} <span className="font-normal text-neutral-400">· {hint}</span>
                        </label>
                        <input
                            id={`identity-${id}`}
                            autoComplete="off"
                            inputMode={numeric ? 'numeric' : undefined}
                            value={identity[id]}
                            onChange={(e) => setIdentity({ ...identity, [id]: e.target.value })}
                            className={INPUT}
                        />
                    </div>
                ))}
            </div>
            <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-end gap-3">
                {!parsed.success && <p role="alert" className="text-xs text-rose-400">{parsed.error.issues[0]?.message}</p>}
                <button type="submit" disabled={saving || !parsed.success} className={SECONDARY}>
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Guardar datos
                </button>
            </div>
        </form>
    );
}
