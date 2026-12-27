import { NextResponse } from 'next/server';
import { fetchBankAccounts } from '@/lib/config/banks.server';

/**
 * GET /api/bank-accounts — cuentas activas del admin.
 * Sin caché: si se cambia una cuenta, nadie debe seguir viendo la anterior.
 */
export const dynamic = 'force-dynamic';

export async function GET() {
    return NextResponse.json({ accounts: await fetchBankAccounts() }, { headers: { 'Cache-Control': 'no-store' } });
}
