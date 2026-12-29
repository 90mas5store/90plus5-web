import { NextResponse, type NextRequest } from 'next/server';
import { requireAdminApi } from '@/lib/auth/requireAdminApi';
import { refreshStore } from '@/lib/cache/refreshStore';
import { marqueeSettingsSchema } from '@/lib/config/marquee';
import { MARQUEE_KEY, getMarqueeSettings, invalidateMarqueeSettingsCache } from '@/lib/marqueeSettings';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export async function GET() {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;
    invalidateMarqueeSettingsCache();
    return NextResponse.json({ settings: await getMarqueeSettings() });
}

export async function POST(request: NextRequest) {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    const parsed = marqueeSettingsSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Datos inválidos' }, { status: 400 });
    }

    const { error } = await createAdminClient()
        .from('store_settings')
        .upsert({ key: MARQUEE_KEY, value: parsed.data, updated_at: new Date().toISOString() }, { onConflict: 'key' });
    if (error) {
        console.error('[admin/settings/marquee]', error);
        return NextResponse.json({ error: 'No se pudo guardar la marquesina' }, { status: 500 });
    }

    invalidateMarqueeSettingsCache();
    await refreshStore();
    return NextResponse.json({ settings: parsed.data });
}
