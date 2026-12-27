import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdminApi } from '@/lib/auth/requireAdminApi';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireOrderPolicy } from '@/lib/orderPolicySettings';
import { ORDER_POLICY_KEY, orderPolicySchema } from '@/lib/config/orderPolicy';

export const dynamic = 'force-dynamic';

export async function GET() {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    try {
        return NextResponse.json({ policy: await requireOrderPolicy() });
    } catch (error) {
        console.error('[admin/settings/order-policy GET]', error);
        return NextResponse.json({ error: 'No se pudieron cargar las reglas del pedido' }, { status: 500 });
    }
}

export async function POST(request: Request) {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    const parsed = orderPolicySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Datos inválidos' }, { status: 400 });
    }

    const { error } = await createAdminClient()
        .from('store_settings')
        .upsert(
            {
                key: ORDER_POLICY_KEY,
                value: parsed.data,
                description: 'Anticipo, plazo de llegada, días de cierre y envío',
                updated_at: new Date().toISOString(),
            },
            { onConflict: 'key' }
        );

    if (error) {
        console.error('[admin/settings/order-policy POST]', error);
        return NextResponse.json({ error: 'No se pudieron guardar las reglas del pedido' }, { status: 500 });
    }

    // Las reglas aparecen en toda la tienda
    revalidatePath('/', 'layout');
    return NextResponse.json({ success: true, policy: parsed.data });
}
