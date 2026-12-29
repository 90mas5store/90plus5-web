import { NextResponse, type NextRequest } from 'next/server';
import { HERO_REPORT_EVENTS, buildHeroReport, type HeroEvent } from '@/lib/analytics/heroReport';
import { getAnalyticsDateRange } from '@/lib/analytics/range';
import { requireAdminApi } from '@/lib/auth/requireAdminApi';
import { createAdminClient } from '@/lib/supabase/admin';
import { readAllRows } from '@/lib/supabase/readAllRows';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    try {
        const { startDate } = getAnalyticsDateRange(request.nextUrl.searchParams.get('range'));
        const db = createAdminClient();
        const events = await readAllRows<HeroEvent>((from, to) =>
            db
                .from('analytics_events')
                .select('event_type, session_id, path, referrer, device, country, city, metadata, created_at')
                .in('event_type', [...HERO_REPORT_EVENTS])
                .gte('created_at', startDate.toISOString())
                .order('created_at')
                .order('id')
                .range(from, to)
        );
        return NextResponse.json(buildHeroReport(events));
    } catch (error) {
        console.error('[admin/analytics/hero]', error);
        return NextResponse.json({ error: 'No se pudo armar el reporte del hero' }, { status: 500 });
    }
}
