import { NextResponse } from 'next/server';
import { fetchPaymentMethods, fetchBankAccounts } from '@/lib/config/banks.server';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
    const [methods, bankAccounts] = await Promise.all([fetchPaymentMethods(), fetchBankAccounts()]);
    return NextResponse.json({ methods, bankAccounts }, { headers: { 'Cache-Control': 'no-store' } });
}
