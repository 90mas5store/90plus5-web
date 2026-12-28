import { NextResponse } from 'next/server';
import { z } from 'zod';
import { sendStoreEmail } from '@/lib/communications/sendStoreEmail';
import { INFO_ROUTES } from '@/lib/config/routes';
import { EMAIL_SITE_URL, SITE_CONFIG } from '@/lib/config/site';
import { ORDERS_COOKIE, ORDERS_LINK_MINUTES } from '@/lib/orders/customerAccess';
import { hasOrders } from '@/lib/orders/customerOrders';
import { limitEmailForm, publicEmailSchema } from '@/lib/security/publicForm';
import { sealToken } from '@/lib/security/sealedToken';

export const dynamic = 'force-dynamic';

const bodySchema = z.object({ email: publicEmailSchema });
/** La respuesta tarda lo mismo haya o no pedidos: no debe revelar quién compró. */
const MIN_RESPONSE_MS = 1500;

async function sendAccessLink(email: string): Promise<void> {
    if (!(await hasOrders(email))) return;
    const token = sealToken('orders-link', { email }, ORDERS_LINK_MINUTES * 60);
    await sendStoreEmail({
        to: email,
        subject: `Tu enlace para ver tus pedidos en ${SITE_CONFIG.name}`,
        heading: 'Entrá a tus pedidos',
        body: `Tocá el botón para ver tus pedidos. El enlace vence en ${ORDERS_LINK_MINUTES} minutos.\n\nSi no lo pediste, ignorá este correo: nadie más puede entrar sin él.`,
        ctaLabel: 'Ver mis pedidos',
        ctaUrl: `${EMAIL_SITE_URL}${INFO_ROUTES.orders}/entrar?t=${token}`,
        footerNote: 'Recibís este correo porque alguien escribió tu dirección en «Mis pedidos».',
        unsubscribable: false,
    });
}

export async function POST(request: Request) {
    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: 'Escribí un correo válido.' }, { status: 400 });

    const limited = await limitEmailForm(request, 'orders-access', parsed.data.email);
    if (limited) return limited;

    await Promise.all([
        sendAccessLink(parsed.data.email).catch((error) => console.error('[orders/access]', error)),
        new Promise((resolve) => setTimeout(resolve, MIN_RESPONSE_MS)),
    ]);
    return NextResponse.json({ ok: true });
}

/** Salir */
export async function DELETE() {
    const response = NextResponse.json({ ok: true });
    response.cookies.delete({ name: ORDERS_COOKIE, path: INFO_ROUTES.orders });
    return response;
}
