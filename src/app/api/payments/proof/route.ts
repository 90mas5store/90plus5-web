import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';

import { paymentProofSchema } from '@/lib/validations';
import { resolveDbPaymentType } from '@/lib/payments/paymentType';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export async function POST(request: NextRequest) {
    // Rate limit: 5 uploads por IP cada 10 minutos
    const ip = getClientIp(request);
    const { allowed, retryAfterMs } = await checkRateLimit(`proof-upload:${ip}`, 5, 10 * 60_000);
    if (!allowed) {
        return NextResponse.json(
            { error: 'Demasiados intentos. Espera unos minutos.' },
            { status: 429, headers: { 'Retry-After': String(Math.ceil(retryAfterMs / 1000)) } }
        );
    }

    let formData: FormData;
    try {
        formData = await request.formData();
    } catch {
        return NextResponse.json({ error: 'Formato de solicitud inválido' }, { status: 400 });
    }

    const rawOrderId = (formData.get('orderId') as string | null)?.trim();
    const rawAmount = (formData.get('amount') as string | null)?.trim();
    const rawBank = (formData.get('bank') as string | null)?.trim();
    const file = formData.get('file') as File | null;

    const parseResult = paymentProofSchema.safeParse({ orderId: rawOrderId });
    if (!parseResult.success || !file) {
        const errorMsg = !file ? 'Archivo requerido' : parseResult.error.issues[0].message;
        return NextResponse.json({ error: errorMsg }, { status: 400 });
    }

    const { orderId } = parseResult.data;

    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!ALLOWED_TYPES.includes(file.type) || !ALLOWED_EXTENSIONS.includes(ext)) {
        return NextResponse.json({ error: 'Formato no permitido. Usa JPG, PNG o WEBP.' }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
        return NextResponse.json({ error: 'La imagen no debe superar 10 MB' }, { status: 400 });
    }

    const supabase = createAdminClient();

    // Verificar que el pedido existe junto con sus pagos actuales
    const { data: order, error: orderError } = await supabase
        .from('orders')
        .select('id, status, total_amount, payments:payments!payments_order_id_fkey (id, status, amount, proof_url, created_at)')
        .eq('id', orderId)
        .maybeSingle();

    if (orderError || !order) {
        return NextResponse.json({ error: 'Pedido no encontrado' }, { status: 404 });
    }

    if (order.status === 'Cancelled' || order.status === 'cancelled') {
        return NextResponse.json({ error: 'Este pedido fue cancelado' }, { status: 409 });
    }

    const payments = Array.isArray(order.payments) ? order.payments : [];
    const verifiedPaidSum = payments
        .filter((p: { status?: string | null }) => p.status === 'verified' || p.status === 'succeeded' || p.status === 'completed')
        .reduce((sum: number, p: { amount?: number | null }) => sum + (Number(p.amount) || 0), 0);
    const totalAmount = Number(order.total_amount) || 0;
    const remainingBalance = Math.max(0, totalAmount - verifiedPaidSum);

    if (remainingBalance <= 0.01) {
        return NextResponse.json({ error: 'Este pedido ya se encuentra 100% pagado' }, { status: 409 });
    }

    // Monto opcional reportado por el cliente (permite abonos parciales por transferencia)
    let reportedAmount = Math.round(remainingBalance * 100) / 100;
    if (rawAmount) {
        const parsed = Number(rawAmount);
        if (Number.isFinite(parsed) && parsed > 0 && parsed <= remainingBalance + 0.01) {
            reportedAmount = Math.min(remainingBalance, Math.round(parsed * 100) / 100);
        }
    }

    // Buscar si ya existe un pago pendiente SIN comprobante adjunto (ej. anticipo recién creado en checkout)
    const pendingPaymentWithoutProof = payments.find(
        (p: { status?: string | null; proof_url?: string | null }) => p.status === 'pending' && !p.proof_url
    );

    // Subir a Supabase Storage
    const filePath = `payment-proofs/${orderId}/${Date.now()}.${ext}`;
    const fileBuffer = await file.arrayBuffer();

    const { error: uploadError } = await supabase.storage
        .from('products')
        .upload(filePath, fileBuffer, {
            contentType: file.type,
            upsert: true,
        });

    if (uploadError) {
        console.error('❌ Storage upload error:', uploadError);
        return NextResponse.json({ error: 'Error al subir la imagen. Intenta de nuevo.' }, { status: 500 });
    }

    // Obtener URL pública
    const { data: urlData } = supabase.storage
        .from('products')
        .getPublicUrl(filePath);

    const proofUrl = urlData.publicUrl;

    const noteParts = [
        rawBank ? `Banco: ${rawBank.slice(0, 60)}` : null,
        reportedAmount < remainingBalance - 0.01
            ? 'Comprobante de abono parcial subido por el cliente'
            : 'Comprobante de pago subido por el cliente',
    ].filter(Boolean);

    // Guardar en DB: adjuntar al pago pendiente sin comprobante o crear un nuevo abono pendiente
    if (pendingPaymentWithoutProof) {
        const updatePayload: Record<string, unknown> = {
            proof_url: proofUrl,
            notes: noteParts.join(' | '),
        };
        if (rawAmount) {
            updatePayload.amount = reportedAmount;
        }
        const { error: updateError } = await supabase
            .from('payments')
            .update(updatePayload)
            .eq('id', pendingPaymentWithoutProof.id);

        if (updateError) {
            console.error('❌ DB update error:', updateError);
            return NextResponse.json({ error: 'Error al guardar el comprobante' }, { status: 500 });
        }
    } else {
        const isFullSettlement = Math.abs(remainingBalance - reportedAmount) <= 0.01;
        const { error: insertError } = await supabase
            .from('payments')
            .insert({
                order_id: orderId,
                amount: reportedAmount,
                type: resolveDbPaymentType({ isFullSettlement }),
                status: 'pending',
                provider: 'manual',
                method: 'Transferencia',
                proof_url: proofUrl,
                notes: noteParts.join(' | '),
            });

        if (insertError) {
            console.error('❌ DB insert error:', insertError);
            return NextResponse.json({ error: 'Error al registrar el comprobante' }, { status: 500 });
        }
    }

    return NextResponse.json({ success: true, proof_url: proofUrl });
}
