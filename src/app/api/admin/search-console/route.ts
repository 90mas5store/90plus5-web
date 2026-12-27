import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth/requireAdminApi';
import { getSearchConsoleResponse } from '@/lib/search-console/report.server';
import { normalizeSearchConsoleRange } from '@/lib/search-console/transform';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    try {
        const range = normalizeSearchConsoleRange(request.nextUrl.searchParams.get('range'));
        return NextResponse.json(await getSearchConsoleResponse(range));
    } catch (error) {
        console.error('[admin/search-console]', error instanceof Error ? error.message : error);
        return NextResponse.json({ error: 'No se pudo consultar Google Search Console' }, { status: 502 });
    }
}
