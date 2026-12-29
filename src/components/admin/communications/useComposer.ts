'use client';

import { useState } from 'react';
import { useAdminReport } from '@/hooks/useAdminReport';
import { orderCandidate } from '@/lib/communications/audience';
import { followupMessage, newMessage } from '@/lib/communications/compose';
import type { AudiencePayload, CommunicationComposePayload, CommunicationRecipientInput, EmailCampaignSummary } from '@/lib/communications/types';

/** El correo que se está armando. Vive arriba de las pestañas para no perderlo al ver el historial. */
export function useComposer(orderId: string | null) {
    const { report: audience, failed, retry } = useAdminReport<AudiencePayload>('/api/admin/communications/audience');
    const [compose, setCompose] = useState<CommunicationComposePayload>(newMessage);
    const [selected, setSelected] = useState<CommunicationRecipientInput[]>([]);
    const [followup, setFollowup] = useState<string | null>(null);
    const [preselected, setPreselected] = useState(false);

    // Desde un pedido se llega con su cliente ya elegido
    const order = audience?.orders.find(({ id }) => id === orderId);
    if (order && !preselected) {
        setPreselected(true);
        setSelected([orderCandidate(order).recipient]);
    }

    const update = (change: Partial<CommunicationComposePayload>) => setCompose((current) => ({ ...current, ...change }));

    return {
        audience,
        failed,
        retry,
        compose,
        update,
        selected,
        setSelected,
        followup,
        writeAgain: (campaign: EmailCampaignSummary, recipients: CommunicationRecipientInput[]) => {
            setSelected(recipients);
            setFollowup(campaign.subject);
            setCompose((current) => followupMessage(current, campaign));
        },
        clear: () => {
            setSelected([]);
            setFollowup(null);
            update({ parentCampaignId: null, ...(compose.audienceSource === 'followup' ? { audienceSource: 'orders' } : {}) });
        },
    };
}
