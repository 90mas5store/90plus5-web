'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Factor } from '@supabase/supabase-js';
import { toast } from 'react-hot-toast';
import { Loader2, ShieldCheck, Smartphone, Trash2 } from 'lucide-react';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { CARD, INPUT, PRIMARY, SECONDARY } from '@/components/admin/surfaces';
import { mfaErrorMessage } from '@/lib/auth/mfaErrors';
import { SITE_CONFIG } from '@/lib/config/site';
import { createClient } from '@/lib/supabase/client';
import { formatDate } from '@/lib/utils';
import TotpCodeInput, { TOTP_LENGTH } from './TotpCodeInput';

interface Enrollment {
    factorId: string;
    qrCode: string;
    secret: string;
}

/** Activa, muestra y quita las apps de autenticación de quien tiene la sesión abierta. */
export default function TwoFactorSettings() {
    const router = useRouter();
    const [supabase] = useState(() => createClient());
    const [factors, setFactors] = useState<Factor[] | null>(null);
    const [loadFailed, setLoadFailed] = useState(false);
    const [deviceName, setDeviceName] = useState('');
    const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
    const [code, setCode] = useState('');
    const [busy, setBusy] = useState(false);
    const [removing, setRemoving] = useState<Factor | null>(null);

    const load = useCallback(async () => {
        const { data, error } = await supabase.auth.mfa.listFactors();
        setLoadFailed(Boolean(error));
        if (data) setFactors(data.all.filter((factor) => factor.status === 'verified'));
    }, [supabase]);

    useEffect(() => { void load(); }, [load]);

    const startEnrollment = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        try {
            // Un intento que quedó a medias ocuparía el nombre
            const { data: current } = await supabase.auth.mfa.listFactors();
            for (const factor of current?.all ?? []) {
                if (factor.status === 'unverified') await supabase.auth.mfa.unenroll({ factorId: factor.id });
            }
            const { data, error } = await supabase.auth.mfa.enroll({
                factorType: 'totp',
                friendlyName: deviceName.trim(),
                issuer: SITE_CONFIG.name,
            });
            if (error) {
                toast.error(mfaErrorMessage(error));
                return;
            }
            setCode('');
            setEnrollment({ factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret });
        } finally {
            setBusy(false);
        }
    };

    const confirmEnrollment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!enrollment) return;
        setBusy(true);
        try {
            const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: enrollment.factorId, code });
            if (error) {
                toast.error(mfaErrorMessage(error));
                setCode('');
                return;
            }
            toast.success('Dispositivo agregado');
            setEnrollment(null);
            setDeviceName('');
            await load();
            router.refresh(); // Quita el aviso del panel
        } finally {
            setBusy(false);
        }
    };

    const cancelEnrollment = async () => {
        if (!enrollment) return;
        await supabase.auth.mfa.unenroll({ factorId: enrollment.factorId });
        setEnrollment(null);
    };

    const remove = async () => {
        if (!removing) return;
        const { error } = await supabase.auth.mfa.unenroll({ factorId: removing.id });
        if (error) {
            toast.error(mfaErrorMessage(error));
            return;
        }
        await supabase.auth.refreshSession();
        toast.success('Dispositivo quitado');
        await load();
        router.refresh();
    };

    if (loadFailed) {
        return (
            <div className={`${CARD} text-center`}>
                <p className="mb-4 text-sm text-neutral-300">No se pudo cargar tu seguridad.</p>
                <button type="button" onClick={() => void load()} className={SECONDARY}>Reintentar</button>
            </div>
        );
    }
    if (!factors) {
        return (
            <div className={`${CARD} flex justify-center py-16`}>
                <Loader2 className="h-6 w-6 animate-spin text-neutral-400" />
            </div>
        );
    }

    const active = factors.length > 0;

    return (
        <section className={`${CARD} max-w-2xl`}>
            <div className="mb-4 flex items-start gap-3 border-b border-white/[0.06] pb-3.5">
                <ShieldCheck className={`mt-0.5 h-5 w-5 shrink-0 ${active ? 'text-emerald-400' : 'text-amber-400'}`} />
                <div>
                    <h2 className="text-base font-black text-white">
                        Verificación en dos pasos {active ? 'activada' : 'desactivada'}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-neutral-400 sm:text-sm">
                        {active
                            ? 'Para entrar se pide tu contraseña y un código de tu app. Vale solo para tu cuenta: cada administrador activa la suya.'
                            : 'Aunque alguien consiga tu contraseña, no podrá entrar sin el código de tu teléfono. Necesitás una app como Google Authenticator o la de contraseñas de tu iPhone.'}
                    </p>
                </div>
            </div>

            {active && (
                <ul className="mb-5 divide-y divide-white/[0.06]">
                    {factors.map((factor) => (
                        <li key={factor.id} className="flex items-center justify-between gap-3 py-3">
                            <div className="flex min-w-0 items-center gap-3">
                                <Smartphone className="h-4 w-4 shrink-0 text-neutral-400" />
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-bold text-white">{factor.friendly_name || 'Dispositivo'}</p>
                                    <p className="text-xs text-neutral-500">Desde el {formatDate(factor.created_at, false)}</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setRemoving(factor)}
                                aria-label={`Quitar ${factor.friendly_name || 'dispositivo'}`}
                                className="rounded-xl p-2.5 text-neutral-400 transition-colors hover:bg-white/5 hover:text-rose-400"
                            >
                                <Trash2 className="h-4 w-4" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            {enrollment ? (
                <form onSubmit={confirmEnrollment} className="space-y-4">
                    <p className="text-sm text-neutral-300">1. Escaneá este código con tu app de autenticación.</p>
                    {/* eslint-disable-next-line @next/next/no-img-element -- es un SVG generado al momento, no hay nada que optimizar */}
                    <img src={enrollment.qrCode} alt="Código QR para tu app de autenticación" width={192} height={192} className="mx-auto h-48 w-48 rounded-xl bg-white p-2" />
                    <p className="text-xs text-neutral-400">
                        ¿Estás en el mismo teléfono? Copiá esta clave en la app:{' '}
                        <span className="select-all break-all font-mono text-white">{enrollment.secret}</span>
                    </p>
                    <div>
                        <label htmlFor="enroll-code" className="mb-2 block text-sm text-neutral-300">
                            2. Escribí el código de {TOTP_LENGTH} números que te muestra.
                        </label>
                        <TotpCodeInput id="enroll-code" value={code} onChange={setCode} disabled={busy} />
                    </div>
                    <div className="flex gap-2.5">
                        <button type="submit" disabled={busy || code.length !== TOTP_LENGTH} className={`${PRIMARY} flex-1`}>
                            {busy ? 'Comprobando…' : 'Activar'}
                        </button>
                        <button type="button" onClick={() => void cancelEnrollment()} disabled={busy} className={SECONDARY}>Cancelar</button>
                    </div>
                </form>
            ) : (
                <form onSubmit={startEnrollment} className="space-y-3">
                    {factors.length === 1 && (
                        <p className="text-xs leading-relaxed text-amber-200 sm:text-sm">
                            Agregá un segundo dispositivo. Si perdés el único que tenés, solo se puede recuperar el acceso desde Supabase.
                        </p>
                    )}
                    <label htmlFor="device-name" className="block text-xs font-bold text-neutral-400">Nombre del dispositivo</label>
                    <input
                        id="device-name"
                        value={deviceName}
                        onChange={(e) => setDeviceName(e.target.value)}
                        maxLength={40}
                        required
                        placeholder="Ej. Mi teléfono"
                        className={INPUT}
                    />
                    <button type="submit" disabled={busy || !deviceName.trim()} className={`${active ? SECONDARY : PRIMARY} w-full sm:w-auto`}>
                        {busy ? 'Preparando…' : active ? 'Agregar otro dispositivo' : 'Activar verificación en dos pasos'}
                    </button>
                </form>
            )}

            <ConfirmDialog
                open={removing !== null}
                title="¿Quitar este dispositivo?"
                message={
                    factors.length === 1
                        ? 'Es el único. Tu cuenta volverá a entrar solo con contraseña.'
                        : 'Sus códigos dejarán de servir para entrar.'
                }
                confirmLabel="Quitar"
                onConfirm={() => void remove()}
                onCancel={() => setRemoving(null)}
            />
        </section>
    );
}
