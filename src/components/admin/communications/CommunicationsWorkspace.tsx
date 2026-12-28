'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Mail, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { COMMUNICATION_PRESETS } from '@/lib/communications/templates';
import {
    RESEND_DAILY_QUOTA_REFERENCE,
    type AudiencePayload,
    type AudienceSource,
    type CommunicationComposePayload,
    type CommunicationRecipientInput,
    type EmailCampaignSummary,
    type UnsubscribeRow,
} from '@/lib/communications/types';
import AutomaticAlertsTab from './AutomaticAlertsTab';
import AudienceSelector from './AudienceSelector';
import MessageComposer from './MessageComposer';
import EmailPreviewCard from './EmailPreviewCard';
import CampaignHistoryList from './CampaignHistoryList';
import UnsubscribesManager from './UnsubscribesManager';
import FluidSegmentedControl from './FluidSegmentedControl';

type WorkspaceTab = 'compose' | 'alerts' | 'history' | 'unsubscribes';

const INITIAL_PRESET = COMMUNICATION_PRESETS.delay_apology;

function createInitialCompose(): CommunicationComposePayload {
    return {
        campaignType: INITIAL_PRESET.defaultCampaignType,
        templateKey: INITIAL_PRESET.key,
        audienceSource: 'orders',
        subject: INITIAL_PRESET.subject,
        heading: INITIAL_PRESET.heading,
        body: INITIAL_PRESET.body,
        ctaLabel: INITIAL_PRESET.ctaLabel,
        ctaUrl: INITIAL_PRESET.ctaUrl,
        bannerUrl: '',
        couponCode: '',
        couponDiscountPct: null,
        logToOrderNotes: true,
        parentCampaignId: null,
    };
}

export default function CommunicationsWorkspace() {
    const searchParams = useSearchParams();
    const preselectedOrderId = searchParams.get('orderId');
    const appliedPreselectRef = useRef(false);
    const prefersReducedMotion = useReducedMotion();

    const [activeTab, setActiveTab] = useState<WorkspaceTab>('compose');
    const [audience, setAudience] = useState<AudiencePayload | null>(null);
    const [campaigns, setCampaigns] = useState<EmailCampaignSummary[]>([]);
    const [unsubscribes, setUnsubscribes] = useState<UnsubscribeRow[]>([]);
    const [loadingAudience, setLoadingAudience] = useState(true);
    const [loadingHistory, setLoadingHistory] = useState(true);
    const [loadingUnsubscribes, setLoadingUnsubscribes] = useState(true);

    const [compose, setCompose] = useState<CommunicationComposePayload>(createInitialCompose);
    const [selectedRecipients, setSelectedRecipients] = useState<CommunicationRecipientInput[]>([]);
    const [followupLabel, setFollowupLabel] = useState<string | null>(null);

    const [sendingTest, setSendingTest] = useState(false);
    const [sendingCampaign, setSendingCampaign] = useState(false);
    const [confirmOpen, setConfirmOpen] = useState(false);

    const loadAllData = useCallback(async () => {
        setLoadingAudience(true);
        setLoadingHistory(true);
        setLoadingUnsubscribes(true);

        const [audRes, campRes, unsubRes] = await Promise.all([
            fetch('/api/admin/communications/audience').catch(() => null),
            fetch('/api/admin/communications/campaigns').catch(() => null),
            fetch('/api/admin/communications/unsubscribes').catch(() => null),
        ]);

        if (audRes?.ok) {
            const audData: AudiencePayload = await audRes.json();
            setAudience(audData);
        } else {
            toast.error('No se pudo cargar la audiencia de pedidos y clientes.');
        }
        setLoadingAudience(false);

        if (campRes?.ok) {
            const campData = await campRes.json();
            setCampaigns(campData.campaigns || []);
        }
        setLoadingHistory(false);

        if (unsubRes?.ok) {
            const unsubData = await unsubRes.json();
            setUnsubscribes(unsubData.unsubscribes || []);
        }
        setLoadingUnsubscribes(false);
    }, []);

    useEffect(() => {
        loadAllData();
    }, [loadAllData]);

    // Pre-seleccionar un pedido si viene desde /admin/orders/[id]
    useEffect(() => {
        if (!preselectedOrderId || appliedPreselectRef.current || !audience) return;
        const match = audience.orders.find((o) => o.id === preselectedOrderId);
        if (match) {
            appliedPreselectRef.current = true;
            setSelectedRecipients([
                {
                    email: match.customerEmail,
                    name: match.customerName,
                    orderId: match.id,
                },
            ]);
            setCompose((prev) => ({
                ...prev,
                audienceSource: 'orders',
                campaignType: 'transactional',
            }));
        }
    }, [preselectedOrderId, audience]);

    const handleAudienceSourceChange = (source: AudienceSource) => {
        setCompose((prev) => ({ ...prev, audienceSource: source }));
    };

    const handleFollowupCampaign = (
        parentCampaign: EmailCampaignSummary,
        recipients: CommunicationRecipientInput[]
    ) => {
        const updatePreset = COMMUNICATION_PRESETS.batch_update;
        setSelectedRecipients(recipients);
        setFollowupLabel(parentCampaign.subject);
        setCompose((prev) => ({
            ...prev,
            campaignType: parentCampaign.campaign_type,
            templateKey:
                parentCampaign.campaign_type === 'transactional' ? 'batch_update' : 'promotion',
            audienceSource: 'followup',
            subject:
                parentCampaign.campaign_type === 'transactional'
                    ? updatePreset.subject
                    : prev.subject,
            heading:
                parentCampaign.campaign_type === 'transactional'
                    ? updatePreset.heading
                    : prev.heading,
            body:
                parentCampaign.campaign_type === 'transactional' ? updatePreset.body : prev.body,
            ctaLabel:
                parentCampaign.campaign_type === 'transactional'
                    ? updatePreset.ctaLabel
                    : prev.ctaLabel,
            ctaUrl:
                parentCampaign.campaign_type === 'transactional' ? '' : prev.ctaUrl,
            parentCampaignId: parentCampaign.id,
        }));
        setActiveTab('compose');
        toast.success(`Grupo cargado: ${recipients.length} destinatarios listos para seguimiento`);
    };

    const handleSendTest = async (testEmail: string) => {
        setSendingTest(true);
        try {
            const res = await fetch('/api/admin/communications/send', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    mode: 'test',
                    testEmail,
                    ...compose,
                    recipients: selectedRecipients.slice(0, 1),
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Error enviando correo de prueba');
            toast.success(`Correo de prueba enviado a ${data.sentTo}`);
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'No se pudo enviar la prueba');
        } finally {
            setSendingTest(false);
        }
    };

    const handleConfirmSendCampaign = async () => {
        setSendingCampaign(true);
        try {
            const res = await fetch('/api/admin/communications/send', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    mode: 'send',
                    ...compose,
                    recipients: selectedRecipients,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'No se pudo completar el envío');

            const skippedMsg =
                data.skippedUnsubscribed > 0
                    ? ` (${data.skippedUnsubscribed} omitidos por baja)`
                    : '';
            const failedMsg =
                data.failedCount > 0 ? ` · ${data.failedCount} fallidos` : '';

            toast.success(
                `Envío completado: ${data.sentCount} correos enviados${failedMsg}${skippedMsg}`
            );

            setSelectedRecipients([]);
            setFollowupLabel(null);
            setCompose((prev) => ({ ...prev, parentCampaignId: null }));
            await loadAllData();
            setActiveTab('history');
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Error enviando correos');
        } finally {
            setSendingCampaign(false);
        }
    };

    const sentToday = audience?.sentTodayCount ?? 0;
    const unsubscribedCount = audience?.unsubscribedCount ?? unsubscribes.length;
    const hasOrderLinkedRecipients = selectedRecipients.some((r) => Boolean(r.orderId));

    return (
        <div className="max-w-7xl mx-auto space-y-5 sm:space-y-6 pb-28">
            {/* HEADER HOMOLOGADO */}
            <header className="p-4 sm:p-5 md:p-6 rounded-2xl sm:rounded-3xl bg-[#0a0c10]/80 backdrop-blur-xl border border-white/[0.08] relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <span className="p-2 rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
                        <Mail className="w-5 h-5" />
                    </span>
                    <div>
                        <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-white tracking-tight">
                            Comunicaciones &amp; Difusiones
                        </h1>
                        <p className="text-xs sm:text-sm text-neutral-400 mt-0.5">
                            Envía avisos personalizados sobre pedidos activos o campañas promocionales vía Resend.
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={loadAllData}
                    disabled={loadingAudience}
                    className="self-start md:self-auto inline-flex items-center gap-2 bg-white/5 hover:bg-white/10 active:scale-[0.98] text-neutral-300 hover:text-white border border-white/[0.08] rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer disabled:opacity-50"
                >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingAudience ? 'animate-spin' : ''}`} />
                    <span>Actualizar</span>
                </button>
            </header>

            {/* KPIs HOMOLOGADOS */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                <div className="bg-[#0a0c10]/80 backdrop-blur-xl border border-white/[0.08] p-4 sm:p-5 rounded-2xl relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 flex items-center justify-between">
                        <span>Enviados hoy</span>
                        <span
                            className={`w-2 h-2 rounded-full ${
                                sentToday >= RESEND_DAILY_QUOTA_REFERENCE
                                    ? 'bg-amber-400'
                                    : 'bg-emerald-400'
                            }`}
                        />
                    </div>
                    <div className="text-2xl sm:text-3xl font-black text-white font-mono tracking-tight mt-2">
                        {loadingAudience ? '...' : `${sentToday} / ${RESEND_DAILY_QUOTA_REFERENCE}`}
                    </div>
                    <p className="text-[11px] text-neutral-500 mt-1 truncate">
                        Referencia diaria plan Resend Free
                    </p>
                </div>

                <div className="bg-[#0a0c10]/80 backdrop-blur-xl border border-white/[0.08] p-4 sm:p-5 rounded-2xl relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 flex items-center justify-between">
                        <span>Campañas registradas</span>
                        <span className="w-2 h-2 rounded-full bg-primary" />
                    </div>
                    <div className="text-2xl sm:text-3xl font-black text-white font-mono tracking-tight mt-2">
                        {loadingHistory ? '...' : campaigns.length}
                    </div>
                    <p className="text-[11px] text-neutral-500 mt-1 truncate">
                        Con grupos reutilizables para seguimiento
                    </p>
                </div>

                <div className="bg-[#0a0c10]/80 backdrop-blur-xl border border-white/[0.08] p-4 sm:p-5 rounded-2xl relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 flex items-center justify-between">
                        <span>Bajas de marketing</span>
                        <span className="w-2 h-2 rounded-full bg-neutral-400" />
                    </div>
                    <div className="text-2xl sm:text-3xl font-black text-white font-mono tracking-tight mt-2">
                        {loadingAudience ? '...' : unsubscribedCount}
                    </div>
                    <p className="text-[11px] text-neutral-500 mt-1 truncate">
                        Excluidos solo de correos promocionales
                    </p>
                </div>
            </div>

            {/* CONTROL SEGMENTADO DE PESTAÑAS CON RESORTE APPLE DESIGN */}
            <FluidSegmentedControl<WorkspaceTab>
                layoutId="comm-workspace-tab-thumb"
                ariaLabel="Secciones de comunicaciones"
                value={activeTab}
                onChange={setActiveTab}
                options={[
                    { value: 'compose', label: 'Redactar envío' },
                    { value: 'alerts', label: 'Avisos automáticos' },
                    { value: 'history', label: `Historial (${campaigns.length})` },
                    { value: 'unsubscribes', label: `Bajas (${unsubscribedCount})` },
                ]}
            />

            {/* CONTENIDO DE PESTAÑA CON TRANSICIÓN SUAVE */}
            <AnimatePresence mode="wait" initial={false}>
                {activeTab === 'compose' && (
                    <motion.div
                        key="tab-compose"
                        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                        transition={
                            prefersReducedMotion
                                ? { duration: 0.14 }
                                : { type: 'spring', bounce: 0, duration: 0.3 }
                        }
                        className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start"
                    >
                        <div className="lg:col-span-7 space-y-5 sm:space-y-6">
                            <AudienceSelector
                                orders={audience?.orders || []}
                                customers={audience?.customers || []}
                                campaignType={compose.campaignType}
                                audienceSource={compose.audienceSource}
                                onAudienceSourceChange={handleAudienceSourceChange}
                                selectedRecipients={selectedRecipients}
                                onSelectedRecipientsChange={setSelectedRecipients}
                                followupLabel={followupLabel}
                                onClearFollowup={() => {
                                    setFollowupLabel(null);
                                    setCompose((prev) => ({
                                        ...prev,
                                        parentCampaignId: null,
                                        audienceSource: 'orders',
                                    }));
                                }}
                                loading={loadingAudience}
                            />

                            <MessageComposer
                                value={compose}
                                onChange={setCompose}
                                coupons={audience?.coupons || []}
                                hasOrderLinkedRecipients={hasOrderLinkedRecipients}
                            />
                        </div>

                        <div className="lg:col-span-5">
                            <EmailPreviewCard
                                compose={compose}
                                selectedRecipients={selectedRecipients}
                                defaultTestEmail={audience?.adminEmail || ''}
                                sentTodayCount={sentToday}
                                sendingTest={sendingTest}
                                sendingCampaign={sendingCampaign}
                                onSendTest={handleSendTest}
                                onRequestSendCampaign={() => setConfirmOpen(true)}
                            />
                        </div>
                    </motion.div>
                )}

                {activeTab === 'alerts' && (
                    <motion.div key="tab-alerts" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.14 }}>
                        <AutomaticAlertsTab />
                    </motion.div>
                )}

                {activeTab === 'history' && (
                    <motion.div
                        key="tab-history"
                        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                        transition={
                            prefersReducedMotion
                                ? { duration: 0.14 }
                                : { type: 'spring', bounce: 0, duration: 0.3 }
                        }
                    >
                        <CampaignHistoryList
                            campaigns={campaigns}
                            loading={loadingHistory}
                            onFollowupCampaign={handleFollowupCampaign}
                        />
                    </motion.div>
                )}

                {activeTab === 'unsubscribes' && (
                    <motion.div
                        key="tab-unsubscribes"
                        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                        transition={
                            prefersReducedMotion
                                ? { duration: 0.14 }
                                : { type: 'spring', bounce: 0, duration: 0.3 }
                        }
                    >
                        <UnsubscribesManager
                            unsubscribes={unsubscribes}
                            loading={loadingUnsubscribes}
                            onReactivated={loadAllData}
                        />
                    </motion.div>
                )}
            </AnimatePresence>

            <ConfirmDialog
                open={confirmOpen}
                danger={false}
                title={`¿Enviar correo a ${selectedRecipients.length} destinatario${selectedRecipients.length === 1 ? '' : 's'}?`}
                message={
                    compose.campaignType === 'transactional'
                        ? `Se enviará el aviso "${compose.subject}" de forma individual a cada destinatario seleccionado.${compose.logToOrderNotes && hasOrderLinkedRecipients ? ' Además se registrará una nota interna en cada pedido.' : ''}`
                        : `Se enviará la difusión promocional "${compose.subject}" respetando automáticamente la lista de bajas.`
                }
                confirmLabel="Sí, enviar ahora"
                onConfirm={handleConfirmSendCampaign}
                onCancel={() => setConfirmOpen(false)}
            />
        </div>
    );
}
