import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { OrderItemsError, priceOrderItems } from '@/lib/orders/priceOrderItems';
import { resolveDiscount } from '@/lib/orders/resolveDiscount';
import { discountValidateSchema } from '@/lib/validations';

export async function POST(request: NextRequest) {
    try {
        // 🛡️ Rate limit — 20 req / 10min por IP
        const ip = getClientIp(request);
        const { allowed, retryAfterMs } = await checkRateLimit(`discount-validate:${ip}`, 20, 10 * 60_000);
        if (!allowed) {
            return NextResponse.json(
                { valid: false, message: 'Demasiados intentos. Intenta más tarde.' },
                { status: 429, headers: { 'Retry-After': String(Math.ceil(retryAfterMs / 1000)) } }
            );
        }

        const rawBody = await request.json().catch(() => null);
        const parseResult = discountValidateSchema.safeParse(rawBody);
        if (!parseResult.success) {
            const message = parseResult.error.issues.map(i => i.message).join(' | ');
            return NextResponse.json({ valid: false, message: `Datos incompletos o inválidos: ${message}` }, { status: 400 });
        }

        const { code, email, items } = parseResult.data;
        const supabase = createAdminClient();

        // Mismo cálculo que al crear el pedido: lo que se muestra es lo que se cobra
        const priced = await priceOrderItems(supabase, items);
        const discount = await resolveDiscount(supabase, { code, email, items: priced.items, products: priced.products });

        return NextResponse.json({
            valid: true,
            discount_pct: discount.pct,
            discount_amount: discount.amount,
            eligible_subtotal: discount.eligibleSubtotal,
            scope_description: discount.scopeDescription,
            message: `Descuento del ${discount.pct}% aplicado`,
        });
    } catch (error) {
        if (error instanceof OrderItemsError) {
            return NextResponse.json({ valid: false, message: error.message });
        }
        console.error('Error validating discount code:', error);
        return NextResponse.json({ valid: false, message: 'Error al validar el código' }, { status: 500 });
    }
}
