'use client';

import { useMemo, useState } from 'react';
import { Send, FlaskConical, Loader2, AlertTriangle } from 'lucide-react';
import { renderCommunicationHtml } from '@/lib/communications/templates';
import {
    RESEND_DAILY_QUOTA_REFERENCE,
    type CommunicationComposePayload,
    type CommunicationRecipientInput,
} from '@/lib/communications/types';

interface EmailPreviewCardProps {
    compose: CommunicationComposePayload;
    selectedRecipients: CommunicationRecipientInput[];
    defaultTestEmail: string;
    sentTodayCount: number;
    sendingTest: boolean;
    sendingCampaign: boolean;
    onSendTest: (testEmail: string) => void;
    onRequestSendCampaign: () => void;
}

export default function EmailPreviewCard({
    compose,
    selectedRecipients,
    defaultTestEmail,
    sentTodayCount,
    sendingTest,
    sendingCampaign,
    onSendTest,
    onRequestSendCampaign,
}: EmailPreviewCardProps) {
    const [testEmailDraft, setTestEmailDraft] = useState<string | null>(null);
    const effectiveTestEmail = testEmailDraft ?? defaultTestEmail;

    const sampleRecipient = selectedRecipients[0];

    const preview = useMemo(() => {
        return renderCommunicationHtml({
            campaignType: compose.campaignType,
            templateKey: compose.templateKey,
            subject: compose.subject,
            heading: compose.heading,
            body: compose.body,
            customerName: sampleRecipient?.name || 'Carlos Mejía',
            orderId:
                compose.campaignType === 'transactional'
                    ? (sampleRecipient?.orderId ?? 'a1b2c3d4-0000-0000-0000-000000000000')
                    : null,
            ctaLabel: compose.ctaLabel,
            ctaUrl: compose.ctaUrl,
            bannerUrl: compose.bannerUrl,
            couponCode: compose.couponCode,
            couponDiscountPct: compose.couponDiscountPct,
            unsubscribeUrl:
                compose.campaignType === 'marketing' ? '/desuscribir?preview=1' : null,
        });
    }, [compose, sampleRecipient]);

    const projectedToday = sentTodayCount + selectedRecipients.length;
    const exceedsFreeQuota = projectedToday > RESEND_DAILY_QUOTA_REFERENCE;

    const canSend =
        selectedRecipients.length > 0 &&
        compose.subject.trim().length >= 3 &&
        compose.heading.trim().length >= 3 &&
        compose.body.trim().length >= 10 &&
        !sendingCampaign;

    return (
        <section className="bg-[#0a0c10]/80 backdrop-blur-xl border border-white/[0.08] rounded-2xl sm:rounded-3xl p-4 sm:p-6 relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent space-y-4">
            {/* Subheader */}
            <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-white/[0.06]">
                <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-extrabold text-white tracking-tight">
                        3. Vista Previa y Envío
                    </h2>
                    <p className="text-xs text-neutral-400 mt-0.5 truncate">
                        Asunto: <span className="text-neutral-200">{preview.subject || 'Sin asunto'}</span>
                    </p>
                </div>
            </div>

            {/* Vista previa aislada del HTML real */}
            <div className="rounded-2xl overflow-hidden border border-white/[0.08] bg-[#07080a]">
                <iframe
                    title="Vista previa del correo"
                    srcDoc={preview.html}
                    sandbox=""
                    className="w-full h-[460px] sm:h-[520px] bg-[#07080a] block"
                />
            </div>

            {/* Envío de prueba */}
            <div className="pt-2 space-y-2">
                <label htmlFor="comm-test-email" className="text-xs font-bold text-neutral-300 block">
                    Probar antes de enviar
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                    <input
                        id="comm-test-email"
                        type="email"
                        value={effectiveTestEmail}
                        onChange={(e) => setTestEmailDraft(e.target.value)}
                        placeholder="tu-correo@ejemplo.com"
                        className="flex-1 bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all"
                    />
                    <button
                        type="button"
                        disabled={sendingTest || !effectiveTestEmail.includes('@')}
                        onClick={() => onSendTest(effectiveTestEmail)}
                        className="inline-flex items-center justify-center gap-2 bg-white/[0.06] hover:bg-white/10 active:scale-[0.98] text-neutral-200 hover:text-white rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer disabled:opacity-40 shrink-0"
                    >
                        {sendingTest ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                            <FlaskConical className="w-3.5 h-3.5" />
                        )}
                        <span>Enviarme prueba</span>
                    </button>
                </div>
            </div>

            {/* Aviso de cuota diaria Resend Free */}
            {exceedsFreeQuota && (
                <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <p>
                        Hoy ya llevas <strong>{sentTodayCount}</strong> correos enviados. Este lote sumaría <strong>{projectedToday}</strong>. Si usas el plan gratuito de Resend (100/día), divide el envío o verifica tu cuota.
                    </p>
                </div>
            )}

            {/* CTA Principal Único */}
            <div className="pt-2 border-t border-white/[0.06] space-y-2">
                <button
                    type="button"
                    disabled={!canSend}
                    onClick={onRequestSendCampaign}
                    className="w-full inline-flex items-center justify-center gap-2 bg-white text-black font-extrabold hover:bg-neutral-200 active:scale-[0.98] rounded-xl px-4 py-3 text-xs sm:text-sm transition-all shadow-sm cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                    {sendingCampaign ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                        <Send className="w-4 h-4" />
                    )}
                    <span>
                        {sendingCampaign
                            ? 'Enviando correos...'
                            : selectedRecipients.length === 0
                              ? 'Selecciona destinatarios para enviar'
                              : `Enviar a ${selectedRecipients.length} destinatario${selectedRecipients.length === 1 ? '' : 's'}`}
                    </span>
                </button>
                <p className="text-[11px] text-neutral-500 text-center">
                    Cada cliente recibe un correo individual personalizado vía Resend sin ver los correos de otros clientes.
                </p>
            </div>
        </section>
    );
}
