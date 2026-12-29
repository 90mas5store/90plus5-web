import { NextRequest, NextResponse } from 'next/server';
import { saveErrorMessage } from '@/lib/admin/saveError';
import { requireAdminApi } from '@/lib/auth/requireAdminApi';
import { createAdminClient } from '@/lib/supabase/admin';
import { normalizeEmail } from '@/lib/communications/unsubscribeToken';

export const dynamic = 'force-dynamic';

export async function GET() {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    try {
        const supabase = createAdminClient();
        const { data, error } = await supabase
            .from('email_unsubscribes')
            .select('*')
            .order('unsubscribed_at', { ascending: false })
            .limit(200);

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({ unsubscribes: data || [] });
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Error cargando bajas';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}

export async function DELETE(request: NextRequest) {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    try {
        const body = await request.json();
        const rawEmail = typeof body?.email === 'string' ? body.email : '';
        if (!rawEmail.includes('@')) {
            return NextResponse.json({ error: 'Correo inválido' }, { status: 400 });
        }

        const supabase = createAdminClient();
        const { error } = await supabase
            .from('email_unsubscribes')
            .delete()
            .eq('email', normalizeEmail(rawEmail));

        if (error) {
            return NextResponse.json({ error: saveErrorMessage(error) }, { status: 500 });
        }

        return NextResponse.json({ ok: true });
    } catch (err: unknown) {
        const message = saveErrorMessage(err);
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
