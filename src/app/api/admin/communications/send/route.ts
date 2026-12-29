import { NextRequest, NextResponse } from 'next/server';
import { saveErrorMessage } from '@/lib/admin/saveError';
import { z } from 'zod';
import { requireAdminApi } from '@/lib/auth/requireAdminApi';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import {
    sendBatchCommunicationEmails,
    sendTestCommunicationEmail,
} from '@/lib/communications/sendBatch';
import { normalizeEmail } from '@/lib/communications/unsubscribeToken';
import type { CommunicationRecipientInput } from '@/lib/communications/types';

export const dynamic = 'force-dynamic';

const recipientSchema = z.object({
    email: z.string().email('Correo de destinatario inválido'),
    name: z.string().max(160).optional().default('Cliente'),
    orderId: z.string().uuid().nullable().optional(),
});

const sendRequestSchema = z.object({
    mode: z.enum(['test', 'send']),
    testEmail: z.string().email('Correo de prueba inválido').optional(),
    campaignType: z.enum(['transactional', 'marketing']),
    templateKey: z.enum(['delay_apology', 'batch_update', 'promotion', 'custom']),
    audienceSource: z.enum(['orders', 'customers', 'manual', 'followup']),
    subject: z.string().trim().min(3, 'El asunto debe tener al menos 3 caracteres').max(180),
    heading: z.string().trim().min(3, 'El título debe tener al menos 3 caracteres').max(180),
    body: z.string().trim().min(10, 'El mensaje debe tener al menos 10 caracteres').max(8000),
    ctaLabel: z.string().trim().max(80).optional().default(''),
    ctaUrl: z.string().trim().max(500).optional().default(''),
    bannerUrl: z.string().trim().max(1000).optional().default(''),
    couponCode: z.string().trim().max(60).optional().default(''),
    couponDiscountPct: z.number().int().min(1).max(100).nullable().optional(),
    logToOrderNotes: z.boolean().optional().default(true),
    parentCampaignId: z.string().uuid().nullable().optional(),
    recipients: z.array(recipientSchema).max(500).optional().default([]),
});

export async function POST(request: NextRequest) {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    try {
        const authClient = await createClient();
        const {
            data: { user },
        } = await authClient.auth.getUser();
        const adminEmail = user?.email || 'admin';

        const rawBody = await request.json();
        const parsed = sendRequestSchema.safeParse(rawBody);
        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues.map((i) => i.message).join(' · ') },
                { status: 400 }
            );
        }

        const data = parsed.data;
        const compose = {
            campaignType: data.campaignType,
            templateKey: data.templateKey,
            audienceSource: data.audienceSource,
            subject: data.subject,
            heading: data.heading,
            body: data.body,
            ctaLabel: data.ctaLabel,
            ctaUrl: data.ctaUrl,
            bannerUrl: data.bannerUrl,
            couponCode: data.couponCode,
            couponDiscountPct: data.couponDiscountPct ?? null,
            logToOrderNotes: data.logToOrderNotes,
            parentCampaignId: data.parentCampaignId ?? null,
        };

        // 1. Modo prueba: envía un solo correo al admin sin guardar campaña
        if (data.mode === 'test') {
            const targetEmail = data.testEmail || adminEmail;
            if (!targetEmail || !targetEmail.includes('@')) {
                return NextResponse.json(
                    { error: 'Escribí un correo válido para la prueba.' },
                    { status: 400 }
                );
            }

            const firstSample = data.recipients[0];
            const result = await sendTestCommunicationEmail({
                toEmail: targetEmail,
                sampleName: firstSample?.name || 'Carlos Prueba',
                sampleOrderId: firstSample?.orderId ?? null,
                compose,
            });

            return NextResponse.json({
                ok: true,
                mode: 'test',
                sentTo: targetEmail,
                resendId: result.id,
            });
        }

        // 2. Modo envío real
        if (data.recipients.length === 0) {
            return NextResponse.json(
                { error: 'Elegí al menos un destinatario antes de enviar.' },
                { status: 400 }
            );
        }

        // Deduplicación:
        // - Marketing: 1 correo por dirección (sin duplicar por múltiples pedidos)
        // - Transaccional: 1 correo por combinación (email + orderId) para informar cada pedido si aplica
        const seen = new Set<string>();
        const uniqueRecipients: CommunicationRecipientInput[] = [];
        for (const r of data.recipients) {
            const normalized = normalizeEmail(r.email);
            const dedupeKey =
                data.campaignType === 'marketing'
                    ? normalized
                    : `${normalized}::${r.orderId || ''}`;
            if (seen.has(dedupeKey)) continue;
            seen.add(dedupeKey);
            uniqueRecipients.push({
                email: normalized,
                name: (r.name || 'Cliente').trim() || 'Cliente',
                orderId: data.campaignType === 'marketing' ? null : (r.orderId ?? null),
            });
        }

        const supabase = createAdminClient();

        // Respetar lista de bajas solo para campañas de marketing
        let unsubscribedSet = new Set<string>();
        if (data.campaignType === 'marketing') {
            const { data: unsubRows } = await supabase
                .from('email_unsubscribes')
                .select('email');
            unsubscribedSet = new Set(
                (unsubRows || []).map((row: { email: string }) => normalizeEmail(row.email))
            );
        }

        const eligibleRecipients: CommunicationRecipientInput[] = [];
        const skippedRecipients: CommunicationRecipientInput[] = [];

        for (const r of uniqueRecipients) {
            if (data.campaignType === 'marketing' && unsubscribedSet.has(r.email)) {
                skippedRecipients.push(r);
            } else {
                eligibleRecipients.push(r);
            }
        }

        if (eligibleRecipients.length === 0) {
            return NextResponse.json(
                {
                    error: 'Todos los destinatarios seleccionados están dados de baja de correos promocionales.',
                },
                { status: 400 }
            );
        }

        // Crear registro de campaña primero para tener campaignId en el enlace de baja
        const { data: campaign, error: insertCampaignError } = await supabase
            .from('email_campaigns')
            .insert({
                created_by: adminEmail,
                campaign_type: data.campaignType,
                template_key: data.templateKey,
                audience_source: data.audienceSource,
                subject: data.subject,
                heading: data.heading,
                body: data.body,
                cta_label: data.ctaLabel || null,
                cta_url: data.ctaUrl || null,
                banner_url: data.bannerUrl || null,
                coupon_code: data.couponCode ? data.couponCode.toUpperCase() : null,
                coupon_discount_pct: data.couponDiscountPct ?? null,
                log_to_order_notes: data.logToOrderNotes,
                parent_campaign_id: data.parentCampaignId ?? null,
                total_recipients: uniqueRecipients.length,
                sent_count: 0,
                failed_count: 0,
                skipped_unsubscribed: skippedRecipients.length,
            })
            .select('id')
            .single();

        if (insertCampaignError || !campaign) {
            return NextResponse.json(
                {
                    error: saveErrorMessage(insertCampaignError, 'No se pudo registrar la campaña. No se envió ningún correo.'),
                },
                { status: 500 }
            );
        }

        // Enviar por lotes con Resend
        const deliveryResults = await sendBatchCommunicationEmails({
            campaignId: campaign.id,
            recipients: eligibleRecipients,
            compose,
        });

        const sentCount = deliveryResults.filter((r) => r.status === 'sent').length;
        const failedCount = deliveryResults.filter((r) => r.status === 'failed').length;

        const recipientRowsToInsert = [
            ...deliveryResults.map((r) => ({
                campaign_id: campaign.id,
                email: r.email,
                customer_name: r.name,
                order_id: r.orderId,
                status: r.status,
                resend_id: r.resendId,
                error_message: r.errorMessage,
            })),
            ...skippedRecipients.map((r) => ({
                campaign_id: campaign.id,
                email: r.email,
                customer_name: r.name,
                order_id: r.orderId ?? null,
                status: 'skipped_unsubscribed' as const,
                resend_id: null,
                error_message: 'Dado de baja de promociones',
            })),
        ];

        await Promise.all([
            supabase.from('email_campaign_recipients').insert(recipientRowsToInsert),
            supabase
                .from('email_campaigns')
                .update({
                    sent_count: sentCount,
                    failed_count: failedCount,
                    skipped_unsubscribed: skippedRecipients.length,
                })
                .eq('id', campaign.id),
        ]);

        // Guardar nota automática en cada pedido vinculado si está activado
        if (data.logToOrderNotes && data.campaignType === 'transactional') {
            const orderIdsNotified = Array.from(
                new Set(
                    deliveryResults
                        .filter((r) => r.status === 'sent' && r.orderId)
                        .map((r) => r.orderId as string)
                )
            );

            if (orderIdsNotified.length > 0) {
                const noteText = `Correo enviado al cliente (${data.templateKey === 'delay_apology' ? 'Disculpa por retraso' : data.templateKey === 'batch_update' ? 'Actualización de lote' : 'Comunicado'}): "${data.subject}"`;
                await supabase.from('order_notes').insert(
                    orderIdsNotified.map((orderId) => ({
                        order_id: orderId,
                        note: noteText,
                        admin_email: adminEmail,
                    }))
                );
            }
        }

        return NextResponse.json({
            ok: true,
            mode: 'send',
            campaignId: campaign.id,
            totalRecipients: uniqueRecipients.length,
            sentCount,
            failedCount,
            skippedUnsubscribed: skippedRecipients.length,
        });
    } catch (err: unknown) {
        const message = saveErrorMessage(err, 'No se pudieron enviar los correos. Revisá el historial antes de repetir.');
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
