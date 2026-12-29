import { COMMUNICATION_PRESETS } from './templates';
import type { CommunicationComposePayload, EmailCampaignSummary, TemplateKey } from './types';

/** Lo que pone cada tipo de mensaje al elegirlo. */
export function presetFields(templateKey: TemplateKey) {
    const { defaultCampaignType, subject, heading, body, ctaLabel, ctaUrl } = COMMUNICATION_PRESETS[templateKey];
    return { templateKey, campaignType: defaultCampaignType, subject, heading, body, ctaLabel, ctaUrl };
}

export const newMessage = (): CommunicationComposePayload => ({
    ...presetFields('delay_apology'),
    audienceSource: 'orders',
    bannerUrl: '',
    couponCode: '',
    couponDiscountPct: null,
    logToOrderNotes: true,
    parentCampaignId: null,
});

/** Volver a escribirle al mismo grupo. En una promoción se conserva lo que ya estaba escrito. */
export function followupMessage(current: CommunicationComposePayload, { id, campaign_type }: EmailCampaignSummary): CommunicationComposePayload {
    return {
        ...current,
        ...(campaign_type === 'transactional' ? presetFields('batch_update') : { templateKey: 'promotion' as const }),
        campaignType: campaign_type,
        audienceSource: 'followup',
        parentCampaignId: id,
    };
}

/** Qué falta para poder mandarlo. Los mínimos son los mismos que revisa el servidor. */
export function missingToSend({ subject, heading, body }: CommunicationComposePayload, recipients: number): string | null {
    if (recipients === 0) return 'Elegí a quién se lo mandás.';
    if (subject.trim().length < 3) return 'Falta el asunto.';
    if (heading.trim().length < 3) return 'Falta el título.';
    if (body.trim().length < 10) return 'El mensaje está muy corto.';
    return null;
}
