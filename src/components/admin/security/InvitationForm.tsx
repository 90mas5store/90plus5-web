'use client';

import { useState } from 'react';
import Link from 'next/link';
import { PRIMARY, SECONDARY } from '@/components/admin/surfaces';
import { ADMIN_ROUTES } from '@/lib/config/routes';
import { createClient } from '@/lib/supabase/client';
import AdminAuthCard from './AdminAuthCard';

/**
 * El enlace sirve una sola vez, así que se usa al tocar el botón y no al abrir la página:
 * los antivirus de correo abren los enlaces antes que la persona y lo gastarían.
 */
export default function InvitationForm({ tokenHash, type }: { tokenHash: string; type: 'invite' | 'recovery' }) {
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(!tokenHash);

    const accept = async () => {
        setBusy(true);
        const { error } = await createClient().auth.verifyOtp({ token_hash: tokenHash, type });
        if (error) {
            setFailed(true);
            setBusy(false);
            return;
        }
        window.location.assign(ADMIN_ROUTES.updatePassword);
    };

    if (failed) {
        return (
            <AdminAuthCard title="Este enlace ya no sirve" description="Venció o ya se usó. Pedile a quien te invitó que te envíe otro.">
                <Link href={ADMIN_ROUTES.login} className={`${SECONDARY} w-full`}>Ir al inicio de sesión</Link>
            </AdminAuthCard>
        );
    }
    return (
        <AdminAuthCard title="Te dieron acceso al panel" description="Continuá para elegir tu contraseña.">
            <button type="button" onClick={() => void accept()} disabled={busy} className={`${PRIMARY} w-full`}>
                {busy ? 'Abriendo…' : 'Continuar'}
            </button>
        </AdminAuthCard>
    );
}
