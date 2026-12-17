'use client';

import { useState } from 'react';
import Link from 'next/link';
import { MailX, CheckCircle2, RotateCcw, ArrowLeft, Loader2 } from 'lucide-react';
import { SITE_CONFIG } from '@/lib/config/site';

interface UnsubscribeClientProps {
    email: string;
    token: string;
    campaignId?: string;
}

export default function UnsubscribeClient({
    email,
    token,
    campaignId,
}: UnsubscribeClientProps) {
    const [status, setStatus] = useState<'idle' | 'unsubscribed' | 'resubscribed' | 'error'>('idle');
    const [reason, setReason] = useState('');
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    const hasParams = Boolean(email && token);

    const submitAction = async (action: 'unsubscribe' | 'resubscribe') => {
        setLoading(true);
        setErrorMessage('');
        try {
            const res = await fetch('/api/communications/unsubscribe', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email,
                    token,
                    action,
                    reason: action === 'unsubscribe' ? reason : undefined,
                    campaignId: campaignId || undefined,
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || 'No se pudo procesar tu solicitud');
            }
            setStatus(action === 'unsubscribe' ? 'unsubscribed' : 'resubscribed');
        } catch (err: unknown) {
            setStatus('error');
            setErrorMessage(err instanceof Error ? err.message : 'Error inesperado');
        } finally {
            setLoading(false);
        }
    };

    return (
        <section className="w-full max-w-md bg-[#0a0c10]/90 backdrop-blur-xl border border-white/[0.08] rounded-3xl p-6 sm:p-8 relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent space-y-6">
            {!hasParams ? (
                <div className="space-y-4 text-center">
                    <div className="mx-auto w-12 h-12 rounded-2xl bg-white/[0.05] border border-white/10 flex items-center justify-center text-neutral-400">
                        <MailX className="w-6 h-6" />
                    </div>
                    <h1 className="text-xl font-black tracking-tight text-white">
                        Enlace incompleto
                    </h1>
                    <p className="text-sm text-neutral-400 leading-relaxed">
                        Este enlace de baja no contiene la verificación necesaria. Usa el enlace incluido al pie de cualquiera de nuestros correos promocionales.
                    </p>
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 text-xs font-bold text-neutral-300 hover:text-white transition-colors pt-2"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Volver a {SITE_CONFIG.name}</span>
                    </Link>
                </div>
            ) : status === 'unsubscribed' ? (
                <div className="space-y-5 text-center">
                    <div className="mx-auto w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                        <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div className="space-y-2">
                        <h1 className="text-xl font-black tracking-tight text-white">
                            Preferencia actualizada
                        </h1>
                        <p className="text-sm text-neutral-300 leading-relaxed">
                            <span className="font-mono text-white">{email}</span> dejará de recibir correos promocionales de {SITE_CONFIG.name}.
                        </p>
                        <p className="text-xs text-neutral-500 leading-relaxed">
                            Seguirás recibiendo únicamente correos importantes sobre pedidos activos, confirmaciones de pago y actualizaciones de entrega.
                        </p>
                    </div>
                    <div className="pt-2 flex flex-col items-center gap-3">
                        <button
                            type="button"
                            onClick={() => submitAction('resubscribe')}
                            disabled={loading}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/10 text-xs font-semibold text-neutral-300 hover:text-white transition-all cursor-pointer disabled:opacity-50"
                        >
                            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
                            <span>Fue un error, volver a suscribirme</span>
                        </button>
                        <Link
                            href="/"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-400 hover:text-white transition-colors"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>Ir a la tienda</span>
                        </Link>
                    </div>
                </div>
            ) : status === 'resubscribed' ? (
                <div className="space-y-5 text-center">
                    <div className="mx-auto w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                        <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div className="space-y-2">
                        <h1 className="text-xl font-black tracking-tight text-white">
                            Suscripción reactivada
                        </h1>
                        <p className="text-sm text-neutral-300 leading-relaxed">
                            Listo, <span className="font-mono text-white">{email}</span> volverá a recibir novedades y promociones de {SITE_CONFIG.name}.
                        </p>
                    </div>
                    <Link
                        href="/"
                        className="block w-full bg-white text-black font-extrabold hover:bg-neutral-200 active:scale-[0.98] rounded-xl px-4 py-3 text-sm transition-all text-center"
                    >
                        Volver a la tienda
                    </Link>
                </div>
            ) : (
                <div className="space-y-5">
                    <div className="flex items-center gap-3">
                        <span className="p-2.5 rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
                            <MailX className="w-5 h-5" />
                        </span>
                        <div>
                            <h1 className="text-lg sm:text-xl font-black tracking-tight text-white">
                                Dejar de recibir promociones
                            </h1>
                            <p className="text-xs text-neutral-400 font-mono truncate max-w-[260px]">
                                {email}
                            </p>
                        </div>
                    </div>

                    <p className="text-sm text-neutral-300 leading-relaxed">
                        Si confirmas, ya no te enviaremos correos de promociones ni lanzamientos. Los avisos importantes sobre tus pedidos activos seguirán llegando normalmente.
                    </p>

                    <div className="space-y-1.5">
                        <label htmlFor="unsub-reason" className="text-xs font-semibold text-neutral-400">
                            Motivo (opcional)
                        </label>
                        <input
                            id="unsub-reason"
                            type="text"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="Ej. Prefiero recibir novedades por WhatsApp"
                            maxLength={200}
                            className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all"
                        />
                    </div>

                    {status === 'error' && errorMessage && (
                        <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3.5 py-2.5">
                            {errorMessage}
                        </p>
                    )}

                    <button
                        type="button"
                        onClick={() => submitAction('unsubscribe')}
                        disabled={loading}
                        className="w-full flex items-center justify-center gap-2 bg-white text-black font-extrabold hover:bg-neutral-200 active:scale-[0.98] rounded-xl px-4 py-3 text-sm transition-all cursor-pointer disabled:opacity-50"
                    >
                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                        <span>Confirmar baja de promociones</span>
                    </button>

                    <div className="text-center">
                        <Link
                            href="/"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-400 hover:text-white transition-colors"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>Cancelar y volver a la tienda</span>
                        </Link>
                    </div>
                </div>
            )}
        </section>
    );
}
