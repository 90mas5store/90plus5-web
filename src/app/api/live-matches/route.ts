import { NextRequest, NextResponse } from 'next/server';
import { loadLiveMatches } from '@/lib/live-matches/getLiveMatches';

export const maxDuration = 30;
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req?: NextRequest) {
  const { data, cache } = await loadLiveMatches(req?.nextUrl.searchParams.get('debug') === '1');
  return NextResponse.json(data, {
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0, proxy-revalidate',
      'CDN-Cache-Control': 'no-store',
      'Vercel-CDN-Cache-Control': 'no-store',
      'X-Live-Cache': cache,
    },
  });
}
