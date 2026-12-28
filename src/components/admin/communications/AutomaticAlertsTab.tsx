'use client';

import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CARD, INPUT, PRIMARY, SECONDARY } from '@/components/admin/surfaces';
import AlertPreview from './AlertPreview';
import ClosingProductsField from './ClosingProductsField';
import EmailImageField from './EmailImageField';
import {
    ALERT_KINDS,
    ALERT_VARIABLES,
    isReady,
    type AlertKind,
    type AlertSamples,
    type AlertsReadiness,
    type CustomerAlertsSettings,
} from '@/lib/config/customerAlerts';

interface AlertsData {
    settings: CustomerAlertsSettings;
    readiness: AlertsReadiness;
    samples: AlertSamples;
    stats: Record<AlertKind, { asked: number; sent: number }> | null;
}

const ALERTS: Record<AlertKind, { title: string; where: string; asked: string }> = {
    cart: {
        title: 'Carrito pendiente',
        where: 'Botón dentro del carrito y casilla en el primer paso del checkout. Un solo recordatorio por mes a cada cliente, y ninguno si ya compró.',
        asked: 'carritos en espera',
    },
    closing: {
        title: 'Próximo cierre de pedidos',
        where: 'Formulario al final del catálogo. Usa los días de cierre de Cuentas & Pagos.',
        asked: 'suscritos',
    },
    team: {
        title: 'Modelos nuevos por equipo',
        where: 'Formulario en la página de cada equipo. Junta en un solo correo lo que subiste desde el último aviso.',
        asked: 'suscripciones',
    },
};

const LABEL = 'text-xs font-semibold text-neutral-300';

function MissingSetup({ readiness }: { readiness: AlertsReadiness }) {
    const pending = [
        !readiness.tables && <>Aplicar <code className="break-all">supabase/migrations/20261231_customer_alerts.sql</code> en la base de datos.</>,
        !readiness.schedule && <>Crear <code>CRON_SECRET</code> en las variables de Vercel, con un texto largo al azar, y volver a publicar.</>,
        !readiness.email && <>Configurar <code>RESEND_API_KEY</code> en Vercel.</>,
    ].filter(Boolean);
    return (
        <div className="mb-4 border-b border-white/[0.06] pb-4">
            <p className="text-sm font-bold text-amber-300">Antes de encenderlos falta:</p>
            <ol className="mt-1.5 list-decimal pl-5 space-y-1 text-sm text-neutral-300">
                {pending.map((step, index) => <li key={index}>{step}</li>)}
            </ol>
        </div>
    );
}

export default function AutomaticAlertsTab() {
    const [data, setData] = useState<AlertsData | null>(null);
    const [failed, setFailed] = useState(false);
    const [saving, setSaving] = useState(false);

    const load = useCallback(async () => {
        setFailed(false);
        try {
            const res = await fetch('/api/admin/settings/customer-alerts');
            if (!res.ok) throw new Error();
            setData(await res.json());
        } catch {
            setFailed(true);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    if (failed) {
        return (
            <section className={CARD}>
                <p className="text-sm text-neutral-300">No se pudieron cargar los avisos.</p>
                <button type="button" onClick={load} className={`${SECONDARY} mt-3`}>Reintentar</button>
            </section>
        );
    }
    if (!data) return <section className={CARD}><p className="text-sm text-neutral-400">Cargando…</p></section>;

    const { settings, readiness, samples, stats } = data;
    const ready = isReady(readiness);

    const update = <K extends AlertKind>(kind: K, patch: Partial<CustomerAlertsSettings[K]>) =>
        setData({ ...data, settings: { ...settings, [kind]: { ...settings[kind], ...patch } } });

    const save = async () => {
        setSaving(true);
        try {
            const res = await fetch('/api/admin/settings/customer-alerts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(settings),
            });
            const result = await res.json().catch(() => null);
            if (!res.ok) throw new Error(result?.error || 'No se pudieron guardar los avisos');
            toast.success('Avisos guardados');
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'No se pudieron guardar los avisos');
        } finally {
            setSaving(false);
        }
    };

    return (
        <section className={CARD}>
            <div className="pb-3.5 border-b border-white/[0.06] mb-4">
                <h2 className="text-sm sm:text-base font-extrabold text-white">Avisos que el cliente pide</h2>
                <p className="mt-0.5 text-xs text-neutral-400 leading-relaxed max-w-[75ch]">
                    Salen solos una vez al día, cerca de las 10 de la mañana. Solo llegan a quien los pidió, y cada correo trae cómo darse de baja.
                </p>
            </div>

            {!ready && <MissingSetup readiness={readiness} />}

            <div className="divide-y divide-white/[0.06]">
                {ALERT_KINDS.map((kind) => {
                    const alert = settings[kind];
                    const { title, where, asked } = ALERTS[kind];
                    return (
                        <div key={kind} className="py-5 first:pt-0">
                            <label className={`flex items-start justify-between gap-4 ${ready || alert.enabled ? 'cursor-pointer' : 'opacity-60'}`}>
                                <span>
                                    <span className="block text-sm font-bold text-white">{title}</span>
                                    <span className="mt-0.5 block text-xs text-neutral-400 leading-relaxed max-w-[70ch]">{where}</span>
                                    {stats && (
                                        <span className="mt-1 block text-xs text-neutral-300">
                                            {stats[kind].asked} {asked} · {stats[kind].sent} enviados en 30 días
                                        </span>
                                    )}
                                </span>
                                <input
                                    type="checkbox"
                                    role="switch"
                                    className="peer sr-only"
                                    checked={alert.enabled}
                                    disabled={!ready && !alert.enabled}
                                    onChange={(event) => update(kind, { enabled: event.target.checked })}
                                />
                                <span
                                    aria-hidden="true"
                                    className={`mt-0.5 flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-white ${alert.enabled ? 'bg-emerald-500 justify-end' : 'bg-white/15'}`}
                                >
                                    <span className="h-5 w-5 rounded-full bg-white" />
                                </span>
                            </label>

                            <details className="mt-3 group">
                                <summary className="inline-flex min-h-9 cursor-pointer items-center text-xs font-semibold text-neutral-300 underline decoration-white/30 underline-offset-4 hover:text-white">
                                    Ver y editar el correo
                                </summary>
                                <div className="mt-3 grid gap-6 lg:grid-cols-2">
                                    <div className="grid content-start gap-3">
                                        {kind === 'cart' && (
                                            <label className={LABEL}>
                                                Horas de espera desde que guardó el carrito
                                                <input type="number" min={2} max={72} value={settings.cart.hours} onChange={(e) => update('cart', { hours: Number(e.target.value) })} className={`${INPUT} mt-1.5`} />
                                            </label>
                                        )}
                                        {kind === 'closing' && (
                                            <label className={LABEL}>
                                                Días antes del cierre
                                                <input type="number" min={1} max={5} value={settings.closing.daysBefore} onChange={(e) => update('closing', { daysBefore: Number(e.target.value) })} className={`${INPUT} mt-1.5`} />
                                            </label>
                                        )}
                                        <label className={LABEL}>
                                            Asunto
                                            <input value={alert.subject} maxLength={120} onChange={(e) => update(kind, { subject: e.target.value })} className={`${INPUT} mt-1.5`} />
                                        </label>
                                        <label className={LABEL}>
                                            Título
                                            <input value={alert.heading} maxLength={120} onChange={(e) => update(kind, { heading: e.target.value })} className={`${INPUT} mt-1.5`} />
                                        </label>
                                        <label className={LABEL}>
                                            Mensaje
                                            <textarea rows={6} value={alert.body} maxLength={1500} onChange={(e) => update(kind, { body: e.target.value })} className={`${INPUT} mt-1.5 leading-relaxed`} />
                                        </label>
                                        <label className={LABEL}>
                                            Botón
                                            <input value={alert.cta} maxLength={40} onChange={(e) => update(kind, { cta: e.target.value })} className={`${INPUT} mt-1.5`} />
                                        </label>
                                        {kind === 'closing' && (
                                            <ClosingProductsField
                                                value={samples.closingChosen}
                                                onChange={(models) =>
                                                    setData({
                                                        ...data,
                                                        samples: { ...samples, closingChosen: models },
                                                        settings: { ...settings, closing: { ...settings.closing, productIds: models.map(({ id }) => id) } },
                                                    })
                                                }
                                            />
                                        )}
                                        <EmailImageField value={alert.image} onChange={(image) => update(kind, { image })} />
                                        <p className="text-xs text-neutral-400 leading-relaxed">
                                            {ALERT_VARIABLES[kind].length > 0 && <>Se completa solo: <code>{ALERT_VARIABLES[kind].join(' · ')}</code>. </>}
                                            {kind !== 'closing' && 'Los productos se agregan solos, con su foto. '}
                                            Para resaltar algo, escribilo **entre asteriscos**.
                                        </p>
                                    </div>
                                    <AlertPreview kind={kind} settings={settings} samples={samples} />
                                </div>
                            </details>
                        </div>
                    );
                })}
            </div>

            <div className="pt-4 border-t border-white/[0.06] flex justify-end">
                <button type="button" onClick={save} disabled={saving} className={`${PRIMARY} w-full sm:w-auto`}>
                    {saving ? 'Guardando…' : 'Guardar avisos'}
                </button>
            </div>
        </section>
    );
}
