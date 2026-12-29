import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth/requireAdminApi';
import { refreshStore } from '@/lib/cache/refreshStore';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireHelpCenter, requireStoreIdentity } from '@/lib/helpSettings';
import { HELP_CENTER_KEY, findUnknownVariables, helpCenterSchema } from '@/lib/config/helpCenter';
import { STORE_IDENTITY_KEY, storeIdentitySchema } from '@/lib/config/storeIdentity';

export const dynamic = 'force-dynamic';

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

async function save(key: string, value: unknown, description: string) {
    const { error } = await createAdminClient()
        .from('store_settings')
        .upsert({ key, value, description, updated_at: new Date().toISOString() }, { onConflict: 'key' });
    if (error) {
        console.error('[admin/settings/help]', key, error);
        return false;
    }
    // La ayuda, el horario y los datos legales están en el pie de toda la tienda
    await refreshStore();
    return true;
}

export async function GET() {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;
    try {
        const [help, identity] = await Promise.all([requireHelpCenter(), requireStoreIdentity()]);
        return NextResponse.json({ help, identity });
    } catch (error) {
        console.error('[admin/settings/help GET]', error);
        return fail('No se pudo cargar la ayuda', 500);
    }
}

/** Guarda las preguntas. */
export async function POST(request: Request) {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    const parsed = helpCenterSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message || 'Datos inválidos', 400);
    const [unknown] = findUnknownVariables(parsed.data);
    if (unknown !== undefined) return fail(`La variable {${unknown}} no existe`, 400);

    if (!(await save(HELP_CENTER_KEY, parsed.data, 'Preguntas frecuentes por tema (/ayuda)'))) {
        return fail('No se pudieron guardar las preguntas', 500);
    }
    return NextResponse.json({ success: true, help: parsed.data });
}

/** Guarda el horario y los datos legales. */
export async function PUT(request: Request) {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    const parsed = storeIdentitySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message || 'Datos inválidos', 400);

    if (!(await save(STORE_IDENTITY_KEY, parsed.data, 'Horario de atención y datos legales'))) {
        return fail('No se pudieron guardar los datos', 500);
    }
    return NextResponse.json({ success: true, identity: parsed.data });
}
