import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { requireAdminApi } from '@/lib/auth/requireAdminApi';
import { buildAccountingReport } from '@/lib/accounting/report.server';
import { isValidPeriod, type Period, type PeriodUnit } from '@/lib/accounting/period';
import { formatDateKeyInStoreTz } from '@/lib/analytics/timezone';

const UNITS: readonly PeriodUnit[] = ['day', 'week', 'month', 'year', 'custom'];

export async function GET(request: NextRequest) {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    const params = request.nextUrl.searchParams;
    const period: Period = {
        unit: UNITS.find((unit) => unit === params.get('unit')) ?? 'custom',
        start: params.get('start') ?? '',
        end: params.get('end') ?? '',
    };
    if (!isValidPeriod(period)) return NextResponse.json({ error: 'Las fechas no son válidas' }, { status: 400 });

    try {
        const report = await buildAccountingReport(await createClient(), period, formatDateKeyInStoreTz(new Date()));
        return NextResponse.json(report, { headers: { 'Cache-Control': 'private, no-store' } });
    } catch (error) {
        console.error('[contabilidad]', error);
        return NextResponse.json({ error: 'No se pudieron leer las cuentas' }, { status: 500 });
    }
}
