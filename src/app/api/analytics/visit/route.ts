import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { isIgnoredRequest } from '@/lib/analytics/ignoredRequest';
import { formatDateKeyInStoreTz } from '@/lib/analytics/timezone';
import { visitSource } from '@/lib/analytics/visits';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { createAdminClient } from '@/lib/supabase/admin';

const visitSchema = z.object({
    referrer: z.string().max(300).nullable(),
    utmSource: z.string().max(100).nullable(),
});

/** Suma una visita al total del día. No guarda IP, sesión, página ni aparato: así lo promete la política de privacidad. */
export async function POST(request: NextRequest) {
    const { allowed } = await checkRateLimit(`visit:${getClientIp(request)}`, 20, 60_000);
    if (!allowed) return NextResponse.json({ ok: false }, { status: 429 });

    const parsed = visitSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });
    if (isIgnoredRequest(request)) return NextResponse.json({ ok: true, ignored: true });

    const { referrer, utmSource } = parsed.data;
    const { error } = await createAdminClient().rpc('count_visit', {
        p_day: formatDateKeyInStoreTz(new Date()),
        p_source: visitSource(referrer, utmSource, request.nextUrl.host),
    });
    if (error) {
        console.error('[analytics/visit]', error.message);
        return NextResponse.json({ ok: false }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
}
