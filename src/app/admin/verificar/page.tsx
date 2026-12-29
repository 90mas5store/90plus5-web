'use client';

import { useEffect, useState } from 'react';
import type { Factor } from '@supabase/supabase-js';
import AdminAuthCard from '@/components/admin/security/AdminAuthCard';
import TotpCodeInput, { TOTP_LENGTH } from '@/components/admin/security/TotpCodeInput';
import { INPUT, PRIMARY } from '@/components/admin/surfaces';
import { mfaErrorMessage } from '@/lib/auth/mfaErrors';
import { ADMIN_ROUTES } from '@/lib/config/routes';
import { createClient } from '@/lib/supabase/client';

/** Segundo paso del ingreso. El middleware trae aquí a quien ya puso su contraseña y tiene una app registrada. */
export default function VerifySecondFactorPage() {
    const [supabase] = useState(() => createClient());
    const [factors, setFactors] = useState<Factor[]>([]);
    const [factorId, setFactorId] = useState('');
    const [code, setCode] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        void supabase.auth.mfa.listFactors().then(({ data, error: listError }) => {
            if (listError) {
                setError(mfaErrorMessage(listError));
                return;
            }
            const verified = data.totp;
            setFactors(verified);
            setFactorId(verified[0]?.id ?? '');
        });
    }, [supabase]);

    const verify = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
        if (verifyError) {
            setError(mfaErrorMessage(verifyError));
            setCode('');
            setBusy(false);
            return;
        }
        // Recarga completa: el servidor tiene que leer la sesión nueva
        window.location.assign(ADMIN_ROUTES.home);
    };

    return (
        <AdminAuthCard title="Escribí tu código" description={`Abrí tu app de autenticación y copiá los ${TOTP_LENGTH} números.`}>
            <form onSubmit={verify} className="space-y-4">
                {factors.length > 1 && (
                    <div>
                        <label htmlFor="factor" className="mb-2 block text-xs font-bold text-neutral-400">Dispositivo</label>
                        <select id="factor" value={factorId} onChange={(e) => setFactorId(e.target.value)} className={INPUT}>
                            {factors.map((factor) => (
                                <option key={factor.id} value={factor.id} className="bg-[#0a0c10]">{factor.friendly_name || 'Dispositivo'}</option>
                            ))}
                        </select>
                    </div>
                )}
                <div>
                    <label htmlFor="mfa-code" className="mb-2 block text-xs font-bold text-neutral-400">Código</label>
                    <TotpCodeInput id="mfa-code" value={code} onChange={setCode} disabled={busy} autoFocus />
                </div>
                {error && <p role="alert" className="text-sm text-rose-400">{error}</p>}
                <button type="submit" disabled={busy || !factorId || code.length !== TOTP_LENGTH} className={`${PRIMARY} w-full`}>
                    {busy ? 'Comprobando…' : 'Entrar'}
                </button>
            </form>
            <form action="/auth/signout" method="post" className="mt-4 text-center">
                <button type="submit" className="text-xs text-neutral-400 transition-colors hover:text-white">Entrar con otra cuenta</button>
            </form>
        </AdminAuthCard>
    );
}
