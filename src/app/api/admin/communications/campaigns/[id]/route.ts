import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth/requireAdminApi';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
    _request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    const { id: campaignId } = await context.params;
    if (!UUID_REGEX.test(campaignId)) {
        return NextResponse.json({ error: 'ID de campaña inválido' }, { status: 400 });
    }

    try {
        const supabase = createAdminClient();
        const [campaignRes, recipientsRes] = await Promise.all([
            supabase.from('email_campaigns').select('*').eq('id', campaignId).single(),
            supabase
                .from('email_campaign_recipients')
                .select('*')
                .eq('campaign_id', campaignId)
                .order('sent_at', { ascending: false }),
        ]);

        if (campaignRes.error) {
            return NextResponse.json({ error: campaignRes.error.message }, { status: 404 });
        }

        return NextResponse.json({
            campaign: campaignRes.data,
            recipients: recipientsRes.data || [],
        });
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Error cargando detalle de campaña';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
