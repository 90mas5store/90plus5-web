'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, Reply, Loader2, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import {
    CAMPAIGN_TYPE_LABELS,
    TEMPLATE_LABELS,
    type CommunicationRecipientInput,
    type EmailCampaignRecipientRow,
    type EmailCampaignSummary,
} from '@/lib/communications/types';

interface CampaignHistoryListProps {
    campaigns: EmailCampaignSummary[];
    loading: boolean;
    onFollowupCampaign: (
        campaign: EmailCampaignSummary,
        recipients: CommunicationRecipientInput[]
    ) => void;
}

export default function CampaignHistoryList({
    campaigns,
    loading,
    onFollowupCampaign,
}: CampaignHistoryListProps) {
    const prefersReducedMotion = useReducedMotion();
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const drawerTransition = prefersReducedMotion
        ? { duration: 0.14 }
        : { type: 'spring' as const, bounce: 0, duration: 0.34 };
    const [recipientsByCampaign, setRecipientsByCampaign] = useState<
        Record<string, EmailCampaignRecipientRow[]>
    >({});
    const [loadingDetailId, setLoadingDetailId] = useState<string | null>(null);
    const [loadingFollowupId, setLoadingFollowupId] = useState<string | null>(null);

    const fetchRecipients = async (campaignId: string): Promise<EmailCampaignRecipientRow[]> => {
        if (recipientsByCampaign[campaignId]) {
            return recipientsByCampaign[campaignId];
        }
        const res = await fetch(`/api/admin/communications/campaigns/${campaignId}`);
        const data = await res.json();
        if (!res.ok) {
            throw new Error(data.error || 'No se pudo cargar el detalle');
        }
        const rows = (data.recipients || []) as EmailCampaignRecipientRow[];
        setRecipientsByCampaign((prev) => ({ ...prev, [campaignId]: rows }));
        return rows;
    };

    const handleToggleExpand = async (campaignId: string) => {
        if (expandedId === campaignId) {
            setExpandedId(null);
            return;
        }
        setExpandedId(campaignId);
        if (!recipientsByCampaign[campaignId]) {
            setLoadingDetailId(campaignId);
            try {
                await fetchRecipients(campaignId);
            } catch (err: unknown) {
                toast.error(err instanceof Error ? err.message : 'Error cargando destinatarios');
            } finally {
                setLoadingDetailId(null);
            }
        }
    };

    const handleFollowup = async (campaign: EmailCampaignSummary) => {
        setLoadingFollowupId(campaign.id);
        try {
            const rows = await fetchRecipients(campaign.id);
            const reusable: CommunicationRecipientInput[] = rows
                .filter((r) => r.status !== 'skipped_unsubscribed')
                .map((r) => ({
                    email: r.email,
                    name: r.customer_name || 'Cliente',
                    orderId: r.order_id,
                }));

            if (reusable.length === 0) {
                toast.error('Esta campaña no tiene destinatarios reutilizables.');
                return;
            }

            onFollowupCampaign(campaign, reusable);
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Error cargando grupo');
        } finally {
            setLoadingFollowupId(null);
        }
    };

    return (
        <section className="bg-[#0a0c10]/80 backdrop-blur-xl border border-white/[0.08] rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-7 relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent">
            <div className="flex items-center justify-between pb-3.5 border-b border-white/[0.06] mb-2">
                <div>
                    <h2 className="text-sm sm:text-base font-extrabold text-white tracking-tight">
                        Historial de Envíos
                    </h2>
                    <p className="text-xs text-neutral-400 mt-0.5">
                        Revisa destinatarios y vuelve a contactar al mismo grupo con un clic.
                    </p>
                </div>
            </div>

            {loading ? (
                <p className="text-xs text-neutral-500 py-10 text-center">
                    Cargando historial de campañas...
                </p>
            ) : campaigns.length === 0 ? (
                <p className="text-xs text-neutral-500 py-10 text-center">
                    Todavía no has enviado ningún comunicado desde este módulo.
                </p>
            ) : (
                <div className="divide-y divide-white/[0.06]">
                    {campaigns.map((campaign) => {
                        const isExpanded = expandedId === campaign.id;
                        const detailRows = recipientsByCampaign[campaign.id] || [];
                        const isTransactional = campaign.campaign_type === 'transactional';

                        return (
                            <div key={campaign.id} className="py-4 space-y-3">
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                                    <div className="min-w-0 space-y-1">
                                        <p className="text-xs sm:text-sm font-extrabold text-white truncate">
                                            {campaign.subject}
                                        </p>

                                        <p className="text-[11px] sm:text-xs text-neutral-400">
                                            <span
                                                className={
                                                    isTransactional
                                                        ? 'text-amber-300 font-semibold'
                                                        : 'text-primary font-semibold'
                                                }
                                            >
                                                {CAMPAIGN_TYPE_LABELS[campaign.campaign_type]}
                                            </span>
                                            {' · '}
                                            {TEMPLATE_LABELS[campaign.template_key] || campaign.template_key}
                                            {' · '}
                                            {new Date(campaign.created_at).toLocaleString('es-HN', {
                                                dateStyle: 'medium',
                                                timeStyle: 'short',
                                            })}
                                            {' · '}
                                            <span className="text-emerald-400 font-semibold">
                                                {campaign.sent_count} enviados
                                            </span>
                                            {campaign.failed_count > 0 && (
                                                <span className="text-red-400 font-semibold">
                                                    {' · '}
                                                    {campaign.failed_count} fallidos
                                                </span>
                                            )}
                                            {campaign.skipped_unsubscribed > 0 && (
                                                <span>
                                                    {' · '}
                                                    {campaign.skipped_unsubscribed} dados de baja
                                                </span>
                                            )}
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                                        <button
                                            type="button"
                                            disabled={loadingFollowupId === campaign.id}
                                            onClick={() => handleFollowup(campaign)}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/10 active:scale-[0.98] text-xs font-bold text-neutral-200 hover:text-white transition-all cursor-pointer disabled:opacity-50"
                                        >
                                            {loadingFollowupId === campaign.id ? (
                                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                            ) : (
                                                <Reply className="w-3.5 h-3.5" />
                                            )}
                                            <span>Enviar actualización a este grupo</span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => handleToggleExpand(campaign.id)}
                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-400 hover:text-white active:scale-95 transition-all cursor-pointer"
                                        >
                                            <span>{isExpanded ? 'Ocultar' : 'Destinatarios'}</span>
                                            <ChevronDown
                                                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                                                    isExpanded ? 'rotate-180' : ''
                                                }`}
                                            />
                                        </button>
                                    </div>
                                </div>

                                <AnimatePresence initial={false}>
                                    {isExpanded && (
                                        <motion.div
                                            key={`recipients-${campaign.id}`}
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: 'auto' }}
                                            exit={{ opacity: 0, height: 0 }}
                                            transition={drawerTransition}
                                            className="overflow-hidden"
                                        >
                                            <div className="pt-2 pl-3 border-l border-white/10 space-y-2">
                                                {loadingDetailId === campaign.id ? (
                                                    <p className="text-xs text-neutral-500 py-2">
                                                        Cargando destinatarios...
                                                    </p>
                                                ) : detailRows.length === 0 ? (
                                                    <p className="text-xs text-neutral-500 py-2">
                                                        Sin destinatarios registrados.
                                                    </p>
                                                ) : (
                                                    <div className="divide-y divide-white/[0.06] max-h-64 overflow-y-auto">
                                                        {detailRows.map((row) => (
                                                            <div
                                                                key={row.id}
                                                                className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
                                                            >
                                                                <div className="min-w-0">
                                                                    <span className="font-semibold text-white">
                                                                        {row.customer_name || 'Cliente'}
                                                                    </span>
                                                                    <span className="text-neutral-400">
                                                                        {' · '}
                                                                        {row.email}
                                                                    </span>
                                                                    {row.order_id && (
                                                                        <>
                                                                            {' · '}
                                                                            <Link
                                                                                href={`/admin/orders/${row.order_id}`}
                                                                                className="inline-flex items-center gap-0.5 font-mono text-neutral-300 hover:text-white underline decoration-white/20"
                                                                            >
                                                                                #{row.order_id.slice(0, 8).toUpperCase()}
                                                                                <ExternalLink className="w-2.5 h-2.5" />
                                                                            </Link>
                                                                        </>
                                                                    )}
                                                                </div>
                                                                <span
                                                                    className={`text-[11px] font-semibold shrink-0 ${
                                                                        row.status === 'sent'
                                                                            ? 'text-emerald-400'
                                                                            : row.status === 'failed'
                                                                              ? 'text-red-400'
                                                                              : 'text-neutral-500'
                                                                    }`}
                                                                >
                                                                    {row.status === 'sent'
                                                                        ? 'Enviado'
                                                                        : row.status === 'failed'
                                                                          ? `Error: ${row.error_message || 'fallo'}`
                                                                          : 'Omitido (baja)'}
                                                                </span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}
