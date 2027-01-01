import { Resend } from 'resend';
import { headers } from 'next/headers';
import { Webhook } from 'svix';
import { CONTACT, SITE_CONFIG } from '@/lib/config/site';
import { renderInboundEmail, type InboundEmail } from '@/lib/communications/inboundEmail';

const RECEIVED_EVENT = 'email.received';

export async function POST(req: Request) {
    const WEBHOOK_SECRET = process.env.RESEND_WEBHOOK_SECRET;

    // Sin secreto no se puede comprobar quién llama: se rechaza
    if (!WEBHOOK_SECRET) {
        console.error('❌ RESEND_WEBHOOK_SECRET no está configurado. Rechazando webhook.');
        return new Response('Webhook secret not configured', { status: 401 });
    }

    const headerPayload = await headers();
    const svix_id = headerPayload.get('svix-id');
    const svix_timestamp = headerPayload.get('svix-timestamp');
    const svix_signature = headerPayload.get('svix-signature');
    if (!svix_id || !svix_timestamp || !svix_signature) {
        return new Response('Missing svix headers', { status: 400 });
    }

    let evt: { type?: string; data?: Partial<InboundEmail> & { email_id?: string } };
    try {
        evt = new Webhook(WEBHOOK_SECRET).verify(await req.text(), {
            'svix-id': svix_id,
            'svix-timestamp': svix_timestamp,
            'svix-signature': svix_signature,
        }) as typeof evt;
    } catch (err) {
        console.error('Error verifying webhook:', err);
        return new Response('Invalid signature', { status: 400 });
    }

    // El mismo webhook puede avisar de correos enviados: reenviarlos crearía un ciclo
    if (evt.type !== RECEIVED_EVENT) return Response.json({ ok: true, ignored: true });

    const email = evt.data;
    if (!email?.from) return Response.json({ error: 'Invalid payload' }, { status: 400 });

    try {
        const resend = new Resend(process.env.RESEND_API_KEY);

        // El aviso no trae el mensaje: hay que pedirlo aparte. Si no se puede, se reenvía igual, diciéndolo.
        let content: Pick<InboundEmail, 'text' | 'html'> = {};
        if (email.email_id) {
            const { data, error } = await resend.emails.receiving.get(email.email_id);
            if (error) console.error('No se pudo leer el correo recibido:', error.message);
            else content = { text: data?.text, html: data?.html };
        }

        const { error } = await resend.emails.send({
            from: `Buzón de ${SITE_CONFIG.name} <${CONTACT.email}>`,
            to: CONTACT.alertEmail,
            ...renderInboundEmail({ ...email, ...content, from: email.from }),
        });
        if (error) throw new Error(error.message);

        return Response.json({ ok: true });
    } catch (error) {
        console.error('Error forwarding email:', error);
        return Response.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
