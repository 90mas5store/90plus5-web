import { NextResponse } from 'next/server';
import { buildMonthlyFunnel, recentMonths, type MonthlyOrder } from '@/lib/analytics/monthlyFunnel';
import { buildMatchdayReport, type MatchdayEvent, type MatchdayOrder } from '@/lib/analytics/matchdayReport';
import { getStoreDayStartIso } from '@/lib/analytics/timezone';
import { requireAdminApi } from '@/lib/auth/requireAdminApi';
import { createAdminClient } from '@/lib/supabase/admin';
import { readAllRows } from '@/lib/supabase/readAllRows';

export const dynamic = 'force-dynamic';

export async function GET() {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    try {
        const now = new Date();
        const since = getStoreDayStartIso(`${recentMonths(now).at(-1)}-01`);
        const db = createAdminClient();
        const [events, orders] = await Promise.all([
            readAllRows<MatchdayEvent>((from, to) =>
                db
                    .from('analytics_events')
                    .select('event_type, session_id, path, referrer, device, country, city, metadata, created_at')
                    .in('event_type', ['page_view', 'product_view', 'add_to_cart', 'checkout_start', 'matchday_view', 'matchday_click'])
                    .gte('created_at', since)
                    .order('created_at')
                    .order('id')
                    .range(from, to)
            ),
            readAllRows<MonthlyOrder & MatchdayOrder>((from, to) =>
                db
                    .from('orders')
                    .select('created_at, status, customer_email, customer_phone, discount_codes (code)')
                    .is('archived_at', null)
                    .order('created_at')
                    .order('id')
                    .range(from, to)
                    .returns<Array<MonthlyOrder & MatchdayOrder>>()
            ),
        ]);
        return NextResponse.json({
            months: buildMonthlyFunnel(events, orders, now),
            matchday: buildMatchdayReport(events, orders, now),
        });
    } catch (error) {
        console.error('[admin/analytics/monthly]', error);
        return NextResponse.json({ error: 'No se pudo armar el tablero mensual' }, { status: 500 });
    }
}
