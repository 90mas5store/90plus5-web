import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ALERT_FOOTER_NOTE, alertIconUrl, cartEmailProduct } from '@/lib/alerts/composeAlert';
import { restoreCartItems, savedCartItemsSchema } from '@/lib/cart/savedCart';
import { restoreCartPath } from '@/lib/cart/savedCartLink';
import { sendStoreEmail } from '@/lib/communications/sendStoreEmail';
import { EMAIL_SITE_URL } from '@/lib/config/site';
import { getAvailableAlerts } from '@/lib/customerAlertsSettings';
import { limitEmailForm, publicEmailSchema } from '@/lib/security/publicForm';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

const bodySchema = z.object({ email: publicEmailSchema, items: savedCartItemsSchema });

/** Envía el carrito a quien lo pide y lo guarda: si no compra, entra en el recordatorio. */
export async function POST(request: Request) {
    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: 'Revisá tu correo y probá de nuevo.' }, { status: 400 });
    const { email, items } = parsed.data;

    const limited = await limitEmailForm(request, 'cart', email);
    if (limited) return limited;
    if (!(await getAvailableAlerts()).cart) return NextResponse.json({ error: 'No está disponible por ahora.' }, { status: 409 });

    const db = createAdminClient();
    const id = crypto.randomUUID();
    try {
        const current = await restoreCartItems(db, items);
        if (current.length === 0) return NextResponse.json({ error: 'Estos modelos ya no están disponibles.' }, { status: 409 });

        const { error } = await db.from('saved_carts').upsert({ id, email, items, saved_at: new Date().toISOString() }, { onConflict: 'id' });
        if (error) throw new Error(error.message);

        await sendStoreEmail({
            to: email,
            subject: 'Aquí está tu carrito, listo para el segundo tiempo',
            heading: 'Tu carrito te espera en el vestuario',
            body: 'Lo guardamos tal como lo dejaste. Cuando estés listo, abrilo desde aquí en cualquier teléfono o computadora y seguí donde quedaste.',
            ctaLabel: 'Abrir mi carrito',
            ctaUrl: `${EMAIL_SITE_URL}${restoreCartPath(id)}`,
            footerNote: ALERT_FOOTER_NOTE,
            eyebrow: 'Tu carrito',
            iconUrl: alertIconUrl('cart'),
            products: current.map(cartEmailProduct),
            unsubscribable: true,
        });
        return NextResponse.json({ ok: true });
    } catch (error) {
        console.error('[cart/email]', error);
        // Si el correo no salió, tampoco queda guardado
        await db.from('saved_carts').delete().eq('id', id);
        return NextResponse.json({ error: 'No pudimos enviar el correo. Probá de nuevo en un momento.' }, { status: 500 });
    }
}
