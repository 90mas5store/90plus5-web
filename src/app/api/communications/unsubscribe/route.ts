import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import {
    normalizeEmail,
    verifyUnsubscribeToken,
} from '@/lib/communications/unsubscribeToken';

export const dynamic = 'force-dynamic';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: NextRequest) {
    try {
        const contentType = request.headers.get('content-type') || '';
        let email = '';
        let token = '';
        let action: 'unsubscribe' | 'resubscribe' = 'unsubscribe';
        let reason: string | null = null;
        let campaignId: string | null = null;

        if (contentType.includes('application/json')) {
            const body = await request.json();
            email = typeof body?.email === 'string' ? body.email : '';
            token = typeof body?.token === 'string' ? body.token : '';
            action = body?.action === 'resubscribe' ? 'resubscribe' : 'unsubscribe';
            reason = typeof body?.reason === 'string' ? body.reason.trim().slice(0, 300) : null;
            campaignId =
                typeof body?.campaignId === 'string' && UUID_REGEX.test(body.campaignId)
                    ? body.campaignId
                    : null;
        } else {
            // Soporte RFC 8058 One-Click Unsubscribe desde query params
            const sp = request.nextUrl.searchParams;
            email = sp.get('email') || '';
            token = sp.get('token') || '';
            const c = sp.get('c') || '';
            campaignId = UUID_REGEX.test(c) ? c : null;
        }

        if (!email || !token || !verifyUnsubscribeToken(email, token)) {
            return NextResponse.json(
                { error: 'El enlace de baja no es válido o expiró.' },
                { status: 400 }
            );
        }

        const normalized = normalizeEmail(email);
        const supabase = createAdminClient();

        if (action === 'resubscribe') {
            const { error } = await supabase
                .from('email_unsubscribes')
                .delete()
                .eq('email', normalized);

            if (error) {
                return NextResponse.json({ error: error.message }, { status: 500 });
            }

            return NextResponse.json({ ok: true, status: 'resubscribed', email: normalized });
        }

        const { error } = await supabase.from('email_unsubscribes').upsert(
            {
                email: normalized,
                reason: reason || null,
                source_campaign_id: campaignId,
                unsubscribed_at: new Date().toISOString(),
            },
            { onConflict: 'email' }
        );

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({ ok: true, status: 'unsubscribed', email: normalized });
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Error procesando solicitud';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
