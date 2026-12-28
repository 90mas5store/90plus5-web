import { NextResponse } from 'next/server';
import { fetchPaymentMethods, getPublicPaymentInfo } from '@/lib/config/banks.server';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

/** Formas de pago y nombres de los bancos. Los números de cuenta solo se entregan con un pedido hecho. */
export async function GET() {
    const [methods, { banks }] = await Promise.all([fetchPaymentMethods(), getPublicPaymentInfo()]);
    return NextResponse.json({ methods, banks }, { headers: { 'Cache-Control': 'no-store' } });
}
