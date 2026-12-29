'use client';

import { useMemo, useState } from 'react';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { CARD, CONTROL, PRIMARY } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import { ADD_BUTTON, HINT, NOTICE } from '@/components/admin/ui/styles';
import { recipientsToSend } from '@/lib/communications/audience';
import { countOf } from '@/lib/utils';
import { missingToSend } from '@/lib/communications/compose';
import { renderCommunicationHtml } from '@/lib/communications/templates';
import { RESEND_DAILY_QUOTA_REFERENCE, type CommunicationComposePayload, type CommunicationRecipientInput } from '@/lib/communications/types';
import EmailFrame from './EmailFrame';
import { useCampaignSender } from './useCampaignSender';

const SAMPLE = { name: 'Carlos Mejía', orderId: 'a1b2c3d4-0000-0000-0000-000000000000' };

interface EmailPreviewCardProps {
    compose: CommunicationComposePayload;
    selected: CommunicationRecipientInput[];
    adminEmail: string;
    sentToday: number;
    onSent: () => void;
}

/** Cómo le llega al cliente, la prueba y el envío. */
export default function EmailPreviewCard({ compose, selected, adminEmail, sentToday, onSent }: EmailPreviewCardProps) {
    const [testEmail, setTestEmail] = useState(adminEmail);
    const [confirming, setConfirming] = useState(false);
    const isPromotion = compose.campaignType === 'marketing';
    const recipients = useMemo(() => recipientsToSend(selected, compose.campaignType), [selected, compose.campaignType]);
    const { sending, sendTest, send } = useCampaignSender(compose, recipients, onSent);

    const [sample] = recipients;
    const { subject, html } = useMemo(
        () =>
            renderCommunicationHtml({
                ...compose,
                customerName: sample?.name || SAMPLE.name,
                orderId: isPromotion ? null : sample?.orderId ?? SAMPLE.orderId,
                unsubscribeUrl: isPromotion ? '/desuscribir?preview=1' : null,
            }),
        [compose, sample, isPromotion],
    );

    const missing = missingToSend(compose, recipients.length);
    const total = countOf(recipients.length, 'persona');
    const after = sentToday + recipients.length;

    return (
        <section className={CARD}>
            <SectionHeader title="3. Revisalo y mandalo" description={`Asunto: ${subject || 'sin asunto'}`} />
            <EmailFrame html={html} />
            <div className="mt-4 flex items-end gap-2">
                <Field label="Probarlo antes" className="flex-1">
                    {(id) => <input id={id} type="email" value={testEmail} onChange={(event) => setTestEmail(event.target.value)} placeholder="tu@correo.com" className={CONTROL} />}
                </Field>
                <button type="button" disabled={!!sending || !testEmail.includes('@')} onClick={() => void sendTest(testEmail)} className={ADD_BUTTON}>
                    {sending === 'test' ? 'Enviando…' : 'Mandar prueba'}
                </button>
            </div>
            <div className="mt-4 space-y-2 border-t border-white/[0.06] pt-4">
                {after > RESEND_DAILY_QUOTA_REFERENCE && (
                    <p className={NOTICE}>
                        El plan gratis de Resend manda {RESEND_DAILY_QUOTA_REFERENCE} correos al día y con este llegarías a {after}. Conviene mandarlo en partes.
                    </p>
                )}
                <button type="button" disabled={!!missing || !!sending} aria-busy={sending === 'send'} onClick={() => setConfirming(true)} className={`${PRIMARY} min-h-12 w-full`}>
                    {sending === 'send' ? 'Enviando…' : recipients.length > 0 ? `Enviar a ${total}` : 'Enviar'}
                </button>
                <p className={HINT}>{missing ?? `Cada quien recibe el suyo, sin ver a los demás. Hoy van ${countOf(sentToday, 'correo')}.`}</p>
            </div>
            <ConfirmDialog
                open={confirming}
                danger={false}
                title={`¿Enviar a ${total}?`}
                message={`«${subject}». ${isPromotion ? 'Quien se dio de baja no lo recibe.' : 'Le llega a cada quien por separado.'} Una vez enviado no se puede deshacer.`}
                confirmLabel="Enviar"
                onConfirm={() => void send()}
                onCancel={() => setConfirming(false)}
            />
        </section>
    );
}
