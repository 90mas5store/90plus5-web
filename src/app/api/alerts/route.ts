import { NextResponse } from 'next/server';
import { getAvailableAlerts } from '@/lib/customerAlertsSettings';

export const dynamic = 'force-dynamic';

/** Qué avisos están encendidos, para el checkout (se arma en el navegador). */
export async function GET() {
    return NextResponse.json(await getAvailableAlerts());
}
