'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Factor } from '@supabase/supabase-js';
import { toast } from 'react-hot-toast';
import { Smartphone, Trash2 } from 'lucide-react';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { CARD, CONTROL, PRIMARY, SECONDARY } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import IconButton from '@/components/admin/ui/IconButton';
import ListRow from '@/components/admin/ui/ListRow';
import { ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import { NOTICE } from '@/components/admin/ui/styles';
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
            <section className={CARD}>
                <LoadFailed onRetry={() => void load()} />
            </section>
        );
    }
    if (!factors) {
        return (
            <section className={CARD}>
                <ListLoading label="Cargando tu seguridad" />
            </section>
        );
    }

    const active = factors.length > 0;

    return (
        <section className={CARD}>
            <SectionHeader
                title="Verificación en dos pasos"
                count={active ? 'encendida' : 'apagada'}
                description={
                    active
                        ? 'Para entrar se pide tu contraseña y un código de tu app. Vale solo para tu cuenta: cada administrador activa la suya.'
                        : 'Aunque alguien consiga tu contraseña, no podrá entrar sin el código de tu teléfono. Necesitás una app como Google Authenticator o la de contraseñas de tu iPhone.'
                }
            />

            {active && (
                <ul className="mb-5 divide-y divide-white/[0.06]">
                    {factors.map((factor) => (
                        <ListRow
                            key={factor.id}
                            title={factor.friendly_name || 'Dispositivo'}
                            details={[`Desde el ${formatDate(factor.created_at, false)}`]}
                            icon={<Smartphone aria-hidden className="h-5 w-5" />}
                        >
                            <IconButton danger icon={Trash2} label={`Quitar ${factor.friendly_name || 'dispositivo'}`} onClick={() => setRemoving(factor)} />
                        </ListRow>
                    ))}
                </ul>
            )}

            {enrollment ? (
                <form onSubmit={confirmEnrollment} className="max-w-md space-y-4">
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
                        <button type="submit" disabled={busy || code.length !== TOTP_LENGTH} className={`${PRIMARY} min-h-11 flex-1`}>
                            {busy ? 'Comprobando…' : 'Activar'}
                        </button>
                        <button type="button" onClick={() => void cancelEnrollment()} disabled={busy} className={`${SECONDARY} min-h-11`}>Cancelar</button>
                    </div>
                </form>
            ) : (
                <form onSubmit={startEnrollment} className="max-w-md space-y-4">
                    {factors.length === 1 && (
                        <p className={NOTICE}>
                            Agregá un segundo dispositivo. Si perdés el único que tenés, solo se puede recuperar el acceso desde Supabase.
                        </p>
                    )}
                    <Field label="Nombre del dispositivo">
                        {(id) => <input id={id} value={deviceName} onChange={(e) => setDeviceName(e.target.value)} maxLength={40} required placeholder="Ej. Mi teléfono" className={CONTROL} />}
                    </Field>
                    <button type="submit" disabled={busy || !deviceName.trim()} className={`${active ? SECONDARY : PRIMARY} min-h-11 w-full sm:w-auto`}>
                        {busy ? 'Preparando…' : active ? 'Agregar otro dispositivo' : 'Encender'}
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
