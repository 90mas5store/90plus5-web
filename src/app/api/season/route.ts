import { NextResponse } from 'next/server';
import { getSeasonSettings, DEFAULT_SEASON_SETTINGS } from '@/lib/seasonSettings';

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        const settings = await getSeasonSettings();
        return NextResponse.json(settings, {
            headers: {
                'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=600',
            },
        });
    } catch (err) {
        console.error('[API /api/season] Error:', err);
        return NextResponse.json(DEFAULT_SEASON_SETTINGS);
    }
}
