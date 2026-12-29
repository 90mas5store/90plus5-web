import { NextResponse, type NextRequest } from 'next/server';
import { getAnalyticsDateRange } from '@/lib/analytics/range';
import { formatDateKeyInStoreTz, getRecentDaysInStoreTz } from '@/lib/analytics/timezone';
import { buildVisitsReport, type DailyVisits } from '@/lib/analytics/visits';
import { requireAdminApi } from '@/lib/auth/requireAdminApi';
import { createAdminClient } from '@/lib/supabase/admin';
import { readAllRows } from '@/lib/supabase/readAllRows';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    try {
        const { startDate, daysToGenerate } = getAnalyticsDateRange(request.nextUrl.searchParams.get('range'));
        const db = createAdminClient();
        const [rows, first] = await Promise.all([
            readAllRows<DailyVisits>((from, to) =>
                db
                    .from('daily_visits')
                    .select('day, source, visits')
                    .gte('day', formatDateKeyInStoreTz(startDate))
                    .order('day')
                    .order('source')
                    .range(from, to)
            ),
            db.from('daily_visits').select('day').order('day').limit(1).maybeSingle(),
        ]);
        if (first.error) throw new Error(first.error.message);
        return NextResponse.json(buildVisitsReport(rows, getRecentDaysInStoreTz(daysToGenerate), first.data?.day ?? null));
    } catch (error) {
        console.error('[admin/analytics/visits]', error);
        return NextResponse.json({ error: 'No se pudo armar el reporte de visitas' }, { status: 500 });
    }
}
