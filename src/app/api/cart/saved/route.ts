import { NextResponse } from 'next/server';
import { z } from 'zod';
import { restoreCartItems, savedCartItemsSchema } from '@/lib/cart/savedCart';
import { getAvailableAlerts } from '@/lib/customerAlertsSettings';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { publicEmailSchema } from '@/lib/security/publicForm';
import { openToken } from '@/lib/security/sealedToken';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

const idSchema = z.string().uuid();
const saveSchema = z.object({ id: idSchema.optional(), email: publicEmailSchema, items: savedCartItemsSchema });
const failure = (error: unknown) => {
    console.error('[cart/saved]', error);
    return NextResponse.json({ error: 'No se pudo guardar o recuperar el carrito' }, { status: 500 });
};

/** Guarda el carrito de quien marcó la casilla. El id que devuelve es la llave para actualizarlo o borrarlo. */
export async function POST(request: Request) {
    const parsed = saveSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 });

    const limit = await checkRateLimit(`cart-save:${getClientIp(request)}`, 30, 10 * 60_000);
    if (!limit.allowed) return NextResponse.json({ error: 'Demasiados intentos' }, { status: 429 });
    if (!(await getAvailableAlerts()).cart) return NextResponse.json({ error: 'No disponible' }, { status: 409 });

    const { id = crypto.randomUUID(), email, items } = parsed.data;
    const { error } = await createAdminClient()
        .from('saved_carts')
        .upsert({ id, email, items, saved_at: new Date().toISOString() }, { onConflict: 'id' });
    return error ? failure(error) : NextResponse.json({ id });
}

/** Desmarcó la casilla o ya compró: no queda nada que recordar. */
export async function DELETE(request: Request) {
    const id = idSchema.safeParse((await request.json().catch(() => null))?.id);
    if (!id.success) return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 });
    const { error } = await createAdminClient().from('saved_carts').delete().eq('id', id.data);
    return error ? failure(error) : NextResponse.json({ ok: true });
}

/** Abre el carrito desde el enlace del correo, con los precios de hoy. */
export async function PUT(request: Request) {
    const id = openToken('cart-restore', (await request.json().catch(() => null))?.token)?.id;
    if (!id) return NextResponse.json({ error: 'Este enlace ya venció.' }, { status: 400 });

    try {
        const db = createAdminClient();
        const { data, error } = await db.from('saved_carts').select('items').eq('id', id).maybeSingle();
        if (error) throw new Error(error.message);
        const items = savedCartItemsSchema.safeParse(data?.items);
        if (!items.success) return NextResponse.json({ error: 'Este carrito ya no está guardado.' }, { status: 404 });
        return NextResponse.json({ items: await restoreCartItems(db, items.data), saved: items.data.length });
    } catch (error) {
        return failure(error);
    }
}
