import { NextResponse } from 'next/server';
import { resolveSubscription, subscriptionSchema } from '@/lib/alerts/subscriptions';
import { openToken } from '@/lib/security/sealedToken';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
    const body = await request.json().catch(() => null);
    const data = openToken('alert-confirm', body?.token);
    const subscription = subscriptionSchema.safeParse(data);
    if (!data || !subscription.success) {
        return NextResponse.json({ error: 'Este enlace ya venció. Pedí el aviso de nuevo.' }, { status: 400 });
    }

    try {
        const { error } = await createAdminClient().from('customer_subscriptions').upsert(
            { email: data.email, topic: data.topic, team_slug: data.teamSlug, confirmed_at: new Date().toISOString() },
            { onConflict: 'email,topic,team_slug' }
        );
        if (error) throw new Error(error.message);
        return NextResponse.json({ ok: true, label: (await resolveSubscription(subscription.data))?.label });
    } catch (error) {
        console.error('[alerts/confirm]', error);
        return NextResponse.json({ error: 'No pudimos activar el aviso. Probá de nuevo en un momento.' }, { status: 500 });
    }
}
