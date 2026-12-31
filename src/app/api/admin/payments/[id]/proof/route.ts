import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminUser } from '@/lib/auth/getAdminUser';
import { createAdminClient } from '@/lib/supabase/admin';
import { parsePaymentProofRef, PAYMENT_PROOF_LINK_SECONDS } from '@/lib/payments/paymentProof';

export const dynamic = 'force-dynamic';

/** Redirige al comprobante con un enlace temporal. Solo administradores. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    if (!(await getAdminUser())) {
        return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) {
        return NextResponse.json({ error: 'Pago inválido' }, { status: 400 });
    }

    const supabase = createAdminClient();
    const { data: payment, error } = await supabase
        .from('payments')
        .select('proof_url')
        .eq('id', id)
        .maybeSingle();

    if (error) {
        console.error('❌ Error consultando el comprobante:', error);
        return NextResponse.json({ error: 'No se pudo consultar el comprobante' }, { status: 500 });
    }

    const ref = payment?.proof_url ? parsePaymentProofRef(payment.proof_url) : null;
    if (!ref) {
        return NextResponse.json({ error: 'Este pago no tiene comprobante' }, { status: 404 });
    }

    const { data: link, error: linkError } = await supabase.storage
        .from(ref.bucket)
        .createSignedUrl(ref.path, PAYMENT_PROOF_LINK_SECONDS);

    if (linkError || !link?.signedUrl) {
        console.error('❌ Error generando el enlace del comprobante:', linkError);
        return NextResponse.json({ error: 'No se pudo abrir el comprobante' }, { status: 502 });
    }

    const response = NextResponse.redirect(link.signedUrl);
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
}
