import { Resend } from 'resend';
import { CONTACT, SITE_CONFIG } from '@/lib/config/site';
import { renderStoreEmail, type StoreEmailContent } from './storeEmail';
import { buildUnsubscribeUrl, normalizeEmail } from './unsubscribeToken';

export interface StoreEmail extends StoreEmailContent {
    to: string;
    /** Los avisos llevan enlace de baja; un acceso que el cliente acaba de pedir, no. */
    unsubscribable: boolean;
}

/** Un correo suelto con el diseño de la tienda. Lanza un error si no se pudo enviar. */
export async function sendStoreEmail({ to, unsubscribable, ...content }: StoreEmail): Promise<void> {
    if (!process.env.RESEND_API_KEY) throw new Error('RESEND_API_KEY no está configurada.');

    const email = normalizeEmail(to);
    const unsubscribeUrl = unsubscribable ? buildUnsubscribeUrl(email) : null;
    const rendered = renderStoreEmail(content, unsubscribeUrl);

    const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
        from: `${SITE_CONFIG.name} <${CONTACT.email}>`,
        replyTo: CONTACT.email,
        to: [email],
        ...rendered,
        ...(unsubscribeUrl && {
            headers: {
                'List-Unsubscribe': `<${unsubscribeUrl}>`,
                'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
            },
        }),
    });
    if (error) throw new Error(error.message || 'No se pudo enviar el correo.');
}
