'use client';

import { useState } from 'react';
import useToastMessage from '@/hooks/useToastMessage';
import { countOf } from '@/lib/utils';
import type { CommunicationComposePayload, CommunicationRecipientInput } from '@/lib/communications/types';

async function post(body: unknown) {
    const response = await fetch('/api/admin/communications/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error);
    return data;
}

const message = (error: unknown) => (error instanceof Error && error.message) || 'No se pudo enviar. Revisá el Historial antes de probar de nuevo.';

/** Mandar la prueba o el correo de verdad. */
export function useCampaignSender(compose: CommunicationComposePayload, recipients: CommunicationRecipientInput[], onSent: () => void) {
    const toast = useToastMessage();
    const [sending, setSending] = useState<'test' | 'send' | null>(null);

    const run = async (mode: 'test' | 'send', task: () => Promise<void>) => {
        if (sending) return;
        setSending(mode);
        try {
            await task();
        } catch (error) {
            toast.error(message(error));
        } finally {
            setSending(null);
        }
    };

    return {
        sending,
        sendTest: (testEmail: string) =>
            run('test', async () => {
                const { sentTo } = await post({ mode: 'test', testEmail, ...compose, recipients: recipients.slice(0, 1) });
                toast.success(`Prueba enviada a ${sentTo}`);
            }),
        send: () =>
            run('send', async () => {
                const { sentCount, failedCount, skippedUnsubscribed } = await post({ mode: 'send', ...compose, recipients });
                const result = [
                    countOf(sentCount, 'correo enviado', 'correos enviados'),
                    failedCount > 0 && countOf(failedCount, 'no salió', 'no salieron'),
                    skippedUnsubscribed > 0 && `${skippedUnsubscribed} sin promociones`,
                ];
                const text = result.filter(Boolean).join(' · ');
                if (failedCount > 0) toast.error(text);
                else toast.success(text);
                onSent();
            }),
    };
}
