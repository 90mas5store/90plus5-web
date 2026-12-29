import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth/requireAdminApi';
import { refreshStore } from '@/lib/cache/refreshStore';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireSocialSettings } from '@/lib/socialSettings';
import { SOCIAL_LINKS_KEY, socialSettingsSchema } from '@/lib/config/socialLinks';

export const dynamic = 'force-dynamic';

export async function GET() {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    try {
        return NextResponse.json({ settings: await requireSocialSettings() });
    } catch (error) {
        console.error('[admin/settings/social GET]', error);
        return NextResponse.json({ error: 'No se pudieron cargar las redes sociales' }, { status: 500 });
    }
}

export async function POST(request: Request) {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    const parsed = socialSettingsSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Datos inválidos' }, { status: 400 });
    }

    const { error } = await createAdminClient()
        .from('store_settings')
        .upsert(
            {
                key: SOCIAL_LINKS_KEY,
                value: parsed.data,
                description: 'Redes sociales y textos de la franja "Seguinos"',
                updated_at: new Date().toISOString(),
            },
            { onConflict: 'key' }
        );

    if (error) {
        console.error('[admin/settings/social POST]', error);
        return NextResponse.json({ error: 'No se pudieron guardar las redes sociales' }, { status: 500 });
    }

    // El footer y los datos estructurados están en toda la tienda
    await refreshStore();
    return NextResponse.json({ success: true, settings: parsed.data });
}
