import { Resend } from 'resend';
import { CONTACT, SITE_CONFIG } from '@/lib/config/site';
import {
    RESEND_BATCH_CHUNK_SIZE,
    type CommunicationComposePayload,
    type CommunicationRecipientInput,
} from './types';
import { renderCommunicationHtml } from './templates';
import { buildUnsubscribeUrl, normalizeEmail } from './unsubscribeToken';

export interface BatchDeliveryResult {
    email: string;
    name: string;
    orderId: string | null;
    status: 'sent' | 'failed';
    resendId: string | null;
    errorMessage: string | null;
}

function getResendClient(): Resend {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
        throw new Error('RESEND_API_KEY no está configurada en las variables de entorno.');
    }
    return new Resend(apiKey);
}

export async function sendTestCommunicationEmail(params: {
    toEmail: string;
    sampleName?: string;
    sampleOrderId?: string | null;
    compose: CommunicationComposePayload;
}): Promise<{ id: string | null }> {
    const resend = getResendClient();
    const unsubscribeUrl =
        params.compose.campaignType === 'marketing'
            ? buildUnsubscribeUrl(params.toEmail)
            : null;

    const rendered = renderCommunicationHtml({
        campaignType: params.compose.campaignType,
        templateKey: params.compose.templateKey,
        subject: params.compose.subject,
        heading: params.compose.heading,
        body: params.compose.body,
        customerName: params.sampleName || 'Cliente de Prueba',
        orderId: params.sampleOrderId || null,
        ctaLabel: params.compose.ctaLabel,
        ctaUrl: params.compose.ctaUrl,
        bannerUrl: params.compose.bannerUrl,
        couponCode: params.compose.couponCode,
        couponDiscountPct: params.compose.couponDiscountPct,
        unsubscribeUrl,
    });

    const { data, error } = await resend.emails.send({
        from: `${SITE_CONFIG.name} <${CONTACT.email}>`,
        replyTo: CONTACT.email,
        to: [normalizeEmail(params.toEmail)],
        subject: `[PRUEBA] ${rendered.subject}`,
        html: rendered.html,
        text: rendered.text,
        ...(unsubscribeUrl
            ? {
                  headers: {
                      'List-Unsubscribe': `<${unsubscribeUrl}>`,
                      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
                  },
              }
            : {}),
    });

    if (error) {
        throw new Error(error.message || 'No se pudo enviar el correo de prueba.');
    }

    return { id: data?.id ?? null };
}

export async function sendBatchCommunicationEmails(params: {
    campaignId: string;
    recipients: CommunicationRecipientInput[];
    compose: CommunicationComposePayload;
}): Promise<BatchDeliveryResult[]> {
    const resend = getResendClient();
    const results: BatchDeliveryResult[] = [];

    for (let offset = 0; offset < params.recipients.length; offset += RESEND_BATCH_CHUNK_SIZE) {
        const chunk = params.recipients.slice(offset, offset + RESEND_BATCH_CHUNK_SIZE);

        const payloads = chunk.map((recipient) => {
            const normalized = normalizeEmail(recipient.email);
            const unsubscribeUrl =
                params.compose.campaignType === 'marketing'
                    ? buildUnsubscribeUrl(normalized, params.campaignId)
                    : null;

            const rendered = renderCommunicationHtml({
                campaignType: params.compose.campaignType,
                templateKey: params.compose.templateKey,
                subject: params.compose.subject,
                heading: params.compose.heading,
                body: params.compose.body,
                customerName: recipient.name,
                orderId: recipient.orderId ?? null,
                ctaLabel: params.compose.ctaLabel,
                ctaUrl: params.compose.ctaUrl,
                bannerUrl: params.compose.bannerUrl,
                couponCode: params.compose.couponCode,
                couponDiscountPct: params.compose.couponDiscountPct,
                unsubscribeUrl,
            });

            return {
                from: `${SITE_CONFIG.name} <${CONTACT.email}>`,
                replyTo: CONTACT.email,
                to: [normalized],
                subject: rendered.subject,
                html: rendered.html,
                text: rendered.text,
                ...(unsubscribeUrl
                    ? {
                          headers: {
                              'List-Unsubscribe': `<${unsubscribeUrl}>`,
                              'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
                          },
                      }
                    : {}),
            };
        });

        try {
            const response = await resend.batch.send(payloads);

            if (response.error) {
                const msg = response.error.message || 'Error en lote de Resend';
                for (const recipient of chunk) {
                    results.push({
                        email: normalizeEmail(recipient.email),
                        name: recipient.name,
                        orderId: recipient.orderId ?? null,
                        status: 'failed',
                        resendId: null,
                        errorMessage: msg,
                    });
                }
            } else {
                const sentItems = response.data?.data ?? [];
                chunk.forEach((recipient, index) => {
                    const resendItem = sentItems[index];
                    results.push({
                        email: normalizeEmail(recipient.email),
                        name: recipient.name,
                        orderId: recipient.orderId ?? null,
                        status: 'sent',
                        resendId: resendItem?.id ?? null,
                        errorMessage: null,
                    });
                });
            }
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Error inesperado enviando lote';
            for (const recipient of chunk) {
                results.push({
                    email: normalizeEmail(recipient.email),
                    name: recipient.name,
                    orderId: recipient.orderId ?? null,
                    status: 'failed',
                    resendId: null,
                    errorMessage: msg,
                });
            }
        }
    }

    return results;
}
