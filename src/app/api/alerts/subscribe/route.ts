import { NextResponse } from 'next/server';
import { z } from 'zod';
import { resolveSubscription, subscriptionSchema } from '@/lib/alerts/subscriptions';
import { sendStoreEmail } from '@/lib/communications/sendStoreEmail';
import { INFO_ROUTES } from '@/lib/config/routes';
import { EMAIL_SITE_URL } from '@/lib/config/site';
import { getAvailableAlerts } from '@/lib/customerAlertsSettings';
import { limitEmailForm, publicEmailSchema } from '@/lib/security/publicForm';
import { sealToken } from '@/lib/security/sealedToken';

export const dynamic = 'force-dynamic';

const CONFIRM_HOURS = 48;
const bodySchema = z.intersection(z.object({ email: publicEmailSchema }), subscriptionSchema);

/** No guarda nada: envía un correo y el aviso empieza cuando su dueño lo confirma. */
export async function POST(request: Request) {
    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: 'Escribí un correo válido.' }, { status: 400 });
    const { email, ...subscription } = parsed.data;

    const limited = await limitEmailForm(request, 'alerts', email);
    if (limited) return limited;

    if (!(await getAvailableAlerts())[subscription.topic]) {
        return NextResponse.json({ error: 'Este aviso no está disponible por ahora.' }, { status: 409 });
    }

    try {
        const target = await resolveSubscription(subscription);
        if (!target) return NextResponse.json({ error: 'No encontramos ese equipo.' }, { status: 404 });

        const token = sealToken(
            'alert-confirm',
            { email, topic: subscription.topic, teamSlug: target.teamSlug },
            CONFIRM_HOURS * 60 * 60
        );
        await sendStoreEmail({
            to: email,
            subject: 'Confirmá tu aviso',
            heading: 'Ya casi: solo falta tu confirmación',
            body: `Pediste que te avisemos por correo sobre **${target.label}**.\n\nTocá el botón y quedás en la lista. Si no fuiste vos, tranquilo: ignorá este correo y no te volvemos a escribir.`,
            ctaLabel: 'Activar el aviso',
            ctaUrl: `${EMAIL_SITE_URL}${INFO_ROUTES.confirmAlert}?t=${token}`,
            footerNote: 'Recibís este correo porque alguien escribió tu dirección para pedir un aviso.',
            unsubscribable: false,
        });
        return NextResponse.json({ ok: true });
    } catch (error) {
        console.error('[alerts/subscribe]', error);
        return NextResponse.json({ error: 'No pudimos enviar el correo. Probá de nuevo en un momento.' }, { status: 500 });
    }
}
