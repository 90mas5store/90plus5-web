import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { calcDeposit, calcShippingCost } from '@/lib/config/orderPolicy';
import { requireOrderPolicy } from '@/lib/orderPolicySettings';
import { SITE_URL } from '@/lib/config/site';
import { createPixelPayHostedCheckout, PixelPayCheckoutError } from '@/lib/pixelpay/client';
import { resolveDbPaymentType } from '@/lib/payments/paymentType';
import { isPixelPayPaymentAvailable } from '@/lib/config/banks.server';
import { ORDER_CURRENCY } from '@/lib/config/payments';
import { parseOrderPayload } from '@/lib/orders/parseOrderPayload';
import { OrderItemsError, priceOrderItems } from '@/lib/orders/priceOrderItems';
import { resolveDiscount } from '@/lib/orders/resolveDiscount';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
    try {
        if (!(await isPixelPayPaymentAvailable())) {
            return NextResponse.json(
                { error: 'El pago con tarjeta no está disponible en este momento.' },
                { status: 503 }
            );
        }

        const ip = getClientIp(req);
        const { allowed } = await checkRateLimit(`pixelpay-init:${ip}`, 15, 60_000);
        if (!allowed) {
            return NextResponse.json({ error: 'Demasiadas solicitudes. Intenta en un momento.' }, { status: 429 });
        }

        const body = await req.json().catch(() => null);
        if (!body || typeof body !== 'object') {
            return NextResponse.json({ error: 'Solicitud inválida.' }, { status: 400 });
        }
        const paymentType: 'deposit' | 'full' = body.paymentType === 'full' ? 'full' : 'deposit';

        const parsedOrder = parseOrderPayload(body.orderPayload);
        if (parsedOrder.success === false) {
            return NextResponse.json(
                { error: `Datos de pedido inválidos: ${parsedOrder.details}` },
                { status: 400 }
            );
        }
        const orderPayload = parsedOrder.data;

        const supabase = createAdminClient();

        // 1. Precios reales y pertenencia/actividad de producto y variante desde la BD (nunca del cliente)
        const { items: secureItems, products: dbProducts, subtotal: calculatedSubtotal } =
            await priceOrderItems(supabase, orderPayload.items);

        // 2. Validar descuento si se proporcionó código
        const { amount: discountAmount, codeId: discountCodeId } = await resolveDiscount(supabase, {
            code: orderPayload.discount_code,
            email: orderPayload.customer_email,
            items: secureItems,
            products: dbProducts,
            forOrder: true,
        });

        const policy = await requireOrderPolicy();
        const shippingCost = calcShippingCost(
            orderPayload.shipping_department ?? '',
            orderPayload.shipping_municipality ?? '',
            policy
        );
        const effectiveSubtotal = calculatedSubtotal - discountAmount;
        let total_amount = effectiveSubtotal + shippingCost;
        const deposit_amount = calcDeposit(total_amount, policy);

        // Monto a cobrar en PixelPay hoy
        let chargeAmount = paymentType === 'full' ? total_amount : deposit_amount;

        if (chargeAmount <= 0) {
            return NextResponse.json({ error: 'Monto de orden inválido' }, { status: 400 });
        }

        // 3. Crear orden atómicamente en Supabase
        const cleanUUID = (id: string | null | undefined) => (!id || id.trim() === '') ? null : id;

        const rpcOrderData = {
            subtotal: calculatedSubtotal,
            deposit_amount,
            total_amount,
            discount_amount: discountAmount,
            // Separada por pasarela y modalidad: no debe reutilizar un pedido por transferencia ni otro monto
            idempotency_key: `pixelpay_${paymentType}_${orderPayload.idempotency_key}`,
            customer_name: orderPayload.customer_name,
            customer_email: orderPayload.customer_email,
            customer_phone: orderPayload.customer_phone,
            shipping_department: orderPayload.shipping_department,
            shipping_municipality: orderPayload.shipping_municipality,
            shipping_address: orderPayload.shipping_address,
        };

        const rpcItems = secureItems.map((item) => ({
            product_id: cleanUUID(item.product_id),
            variant_id: cleanUUID(item.variant_id),
            size_id: cleanUUID(item.size_id),
            patch_id: cleanUUID(item.patch_id),
            quantity: item.quantity,
            unit_price: item.unit_price,
            personalization_type: item.personalization_type || 'none',
            player_id: cleanUUID(item.player_id),
            custom_number: item.custom_number ? String(item.custom_number) : null,
            custom_name: item.custom_name ? item.custom_name.trim() : null,
        }));

        const rpcPayment = {
            amount: chargeAmount,
            type: resolveDbPaymentType({ isFullSettlement: paymentType === 'full' }),
            status: 'pending',
            provider: 'pixelpay',
            method: 'tarjeta',
            notes: `Pago en línea con Tarjeta vía PixelPay (${paymentType === 'full' ? '100% Total' : `${policy.depositPercent}% Anticipo`}). Pendiente de confirmación.`,
        };

        const { data: rpcResult, error: rpcError } = await supabase.rpc('create_order_atomic', {
            p_order: rpcOrderData,
            p_items: rpcItems,
            p_payment: rpcPayment,
            p_discount_code_id: discountCodeId,
            p_discount_amount: discountAmount,
            p_customer_email: orderPayload.customer_email.toLowerCase().trim(),
        });

        if (rpcError || !rpcResult) {
            console.error('❌ [PixelPay initiate] Error en create_order_atomic:', rpcError);
            return NextResponse.json(
                { error: 'Error al registrar el pedido en la base de datos' },
                { status: 500 }
            );
        }

        const orderId: string = rpcResult.order_id;
        const orderNumber: string = rpcResult.order_number || orderId.slice(0, 8).toUpperCase();
        const siteUrl = SITE_URL.replace(/\/$/, '');

        // Pedido repetido (el cliente volvió atrás): se cobra lo que ya quedó registrado, no el nuevo cálculo
        if (rpcResult.duplicate === true) {
            const { data: registered, error: registeredErr } = await supabase
                .from('payments')
                .select('amount, status')
                .eq('order_id', orderId)
                .eq('provider', 'pixelpay')
                .maybeSingle();

            if (registeredErr) throw new Error(`Error consultando el cobro registrado: ${registeredErr.message}`);
            if (!registered || registered.status !== 'pending') {
                return NextResponse.json(
                    { error: `El pedido #${orderNumber} ya fue registrado. Consulta su estado en Rastreo.` },
                    { status: 409 }
                );
            }
            chargeAmount = Number(registered.amount);
            total_amount = Number(rpcResult.total);
        }

        // 4. Construir URLs de retorno (viajan a un tercero: sin datos personales del cliente)
        const returnUrl = `${siteUrl}/checkout/done?orderId=${encodeURIComponent(orderNumber)}&fullOrderId=${encodeURIComponent(orderId)}&total=${total_amount.toFixed(2)}&anticipo=${chargeAmount.toFixed(2)}&envio=${shippingCost.toFixed(2)}&metodo=tarjeta&status=success`;
        const cancelUrl = `${siteUrl}/checkout?cancelled=1&orderId=${encodeURIComponent(orderNumber)}`;
        const callbackUrl = `${siteUrl}/api/checkout/pixelpay/webhook`;

        // 5. Crear el cobro en PixelPay desde el servidor (el cliente nunca recibe la firma ni un monto editable)
        const redirectUrl = await createPixelPayHostedCheckout({
            orderId: orderNumber,
            amount: chargeAmount,
            currency: ORDER_CURRENCY,
            customer: {
                name: orderPayload.customer_name,
                email: orderPayload.customer_email,
                phone: orderPayload.customer_phone,
                address: orderPayload.shipping_address,
                city: orderPayload.shipping_municipality,
                state: orderPayload.shipping_department,
                country: 'HN',
            },
            paymentType,
            shippingAmount: shippingCost,
            returnUrl,
            cancelUrl,
            callbackUrl,
        });

        return NextResponse.json({
            success: true,
            order_id: orderId,
            order_number: orderNumber,
            total: total_amount,
            deposit: chargeAmount,
            shipping: shippingCost,
            redirect_url: redirectUrl,
        });

    } catch (err: unknown) {
        if (err instanceof OrderItemsError) {
            return NextResponse.json({ error: err.message }, { status: err.status });
        }
        if (err instanceof PixelPayCheckoutError) {
            console.error('❌ [PixelPay initiate] Cobro no creado:', err.message);
            return NextResponse.json(
                { error: 'No pudimos conectar con la pasarela de pago. Intenta de nuevo o elige otro método.' },
                { status: 502 }
            );
        }
        console.error('❌ [PixelPay initiate] Error inesperado:', err);
        return NextResponse.json(
            { error: 'Error al iniciar sesión de pago con PixelPay' },
            { status: 500 }
        );
    }
}
