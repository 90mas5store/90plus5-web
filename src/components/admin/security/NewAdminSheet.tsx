'use client';

import { useState } from 'react';
import { CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import FormSheet from '@/components/admin/ui/FormSheet';
import Segmented from '@/components/admin/ui/Segmented';
import { HINT, LABEL } from '@/components/admin/ui/styles';
import type { AdminRole, NewAdmin } from './useAdminUsers';

export const ROLES: { value: AdminRole; label: string }[] = [
    { value: 'admin', label: 'Administrador' },
    { value: 'super_admin', label: 'Súper administrador' },
];

const EMPTY: NewAdmin = { email: '', password: '', role: 'admin' };

export default function NewAdminSheet({ saving, onSave, onClose }: { saving: boolean; onSave: (admin: NewAdmin) => void; onClose: () => void }) {
    const [form, setForm] = useState(EMPTY);
    const set = (change: Partial<NewAdmin>) => setForm((prev) => ({ ...prev, ...change }));
    return (
        <FormSheet
            title="Dar acceso"
            submitLabel={form.password ? 'Crear y dar acceso' : 'Enviar invitación'}
            saving={saving}
            disabled={!form.email.trim()}
            onSubmit={() => onSave(form)}
            onClose={onClose}
        >
            <Field label="Correo">
                {(id) => <input id={id} type="email" autoComplete="off" value={form.email} onChange={(event) => set({ email: event.target.value })} className={CONTROL} />}
            </Field>
            <Field label="Contraseña (opcional)" hint="Sin contraseña, le llega un correo para que elija la suya. Es lo más seguro.">
                {(id) => <input id={id} type="password" autoComplete="new-password" value={form.password} onChange={(event) => set({ password: event.target.value })} className={CONTROL} />}
            </Field>
            <div className="space-y-1.5">
                <p className={LABEL}>Qué puede hacer</p>
                <Segmented label="Qué puede hacer" options={ROLES} value={form.role} onChange={(role) => set({ role })} />
                <p className={HINT}>{form.role === 'admin' ? 'Maneja la tienda, pero no borra para siempre ni da accesos.' : 'Puede todo: también borrar para siempre y dar o quitar accesos.'}</p>
            </div>
        </FormSheet>
    );
}
