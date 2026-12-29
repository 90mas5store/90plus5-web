import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { CUSTOMER_ORDER_STATUS } from '@/lib/orders/customerStatus';
import { parseOrderCode } from '@/lib/orders/orderCode';

/** "Ana P.": la dueña se reconoce y quien adivine un código no se lleva el nombre completo. */
function shortName(fullName: string | null): string | null {
    const [first, last] = (fullName ?? '').trim().split(/\s+/);
    if (!first) return null;
    return last ? `${first} ${last[0].toUpperCase()}.` : first;
}

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;
    const orderId = searchParams.get('id');

    if (!orderId) {
        return NextResponse.json({ success: false, error: 'Código de pedido requerido' }, { status: 400 });
    }

    const code = parseOrderCode(orderId);
    if (!code) {
        return NextResponse.json(
            { success: false, error: 'Ese código no es válido. Son 8 caracteres: números y letras de la A a la F.' },
            { status: 400 }
        );
    }

    try {
        // ⚠️ Usar Service Role Key para saltar RLS ya que el rastreo es público
        const supabase = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.SUPABASE_SERVICE_ROLE_KEY!
        );

        // Construir query base
        let query = supabase
            .from('orders')
            .select(`
                id,
                created_at,
                status,
                customer_name,
                subtotal,
                total_amount,
                deposit_amount,
                shipping_municipality,
                shipping_department,
                order_items (
                    id,
                    quantity,
                    personalization_type,
                    custom_name,
                    custom_number,
                    products (
                        name,
                        image_url,
                        teams (
                            name
                        )
                    ),
                    product_variants (
                        version
                    ),
                    sizes (
                        label
                    )
                ),
                payments:payments!payments_order_id_fkey (
                    amount,
                    status
                )
            `);

        query = code.kind === 'uuid' ? query.eq('id', code.id) : query.gte('id', code.minId).lte('id', code.maxId);

        const { data: orders, error } = await query.is('archived_at', null).limit(1);

        const order = orders?.[0];

        if (error || !order) {
            return NextResponse.json({ success: false, error: 'No encontramos un pedido con ese código. Revisalo en tu correo de confirmación.' }, { status: 404 });
        }

        // 🛡️ Fetch History (Si la tabla existe, traeremos el historial ordenado)
        let orderHistory = [];
        try {
            const { data: historyData } = await supabase
                .from('order_status_history')
                .select('new_status, created_at')
                .eq('order_id', order.id)
                .order('created_at', { ascending: true });
            
            if (historyData && historyData.length > 0) {
                orderHistory = historyData.map((h) => ({
                    status_id: h.new_status,
                    label: CUSTOMER_ORDER_STATUS[h.new_status]?.label || h.new_status,
                    date: h.created_at
                }));
            } else {
                // Fallback para pedidos sin historial: mostrar estado actual con fecha de creación
                orderHistory = [{
                    status_id: order.status,
                    label: CUSTOMER_ORDER_STATUS[order.status]?.label || order.status,
                    date: order.created_at
                }];
            }
        } catch (e) {
            console.warn("No history table yet", e);
        }

        const currentStatus = CUSTOMER_ORDER_STATUS[order.status] || { label: 'En proceso', progress: 25, desc: 'Estamos trabajando en tu pedido.' };

        const verifiedPaidSum = Array.isArray(order.payments) 
            ? order.payments
                .filter((p: any) => p.status === 'verified' || p.status === 'succeeded' || p.status === 'completed')
                .reduce((sum: number, p: any) => sum + (Number(p.amount) || 0), 0)
            : 0;

        return NextResponse.json({
            success: true,
            order: {
                id: order.id,
                customer_name: shortName(order.customer_name),
                date: order.created_at,
                location: `${order.shipping_municipality}, ${order.shipping_department}`,
                items: order.order_items.map((item: Record<string, unknown>) => ({
                    product: (item.products as Record<string, unknown>)?.name,
                    team: ((item.products as Record<string, unknown>)?.teams as Record<string, unknown>)?.name,
                    quantity: item.quantity,
                    image: (item.products as Record<string, unknown>)?.image_url,
                    version: (item.product_variants as Record<string, unknown>)?.version,
                    size: (item.sizes as Record<string, unknown>)?.label || null,
                    personalization: item.personalization_type !== 'none'
                        ? `${item.custom_number || ''} ${item.custom_name || ''}`.trim()
                        : null
                })),
                status: {
                    code: order.status,
                    ...currentStatus
                },
                billing: {
                    subtotal: order.subtotal || 0,
                    total: order.total_amount || 0,
                    deposit_amount: Number(order.deposit_amount) || null,
                    deposit_paid: verifiedPaidSum,
                    remaining: Math.max(0, (order.total_amount || 0) - verifiedPaidSum)
                },
                history: orderHistory
            }
        });

    } catch (error) {
        console.error('Error tracking order:', error);
        return NextResponse.json({ success: false, error: 'No pudimos consultar el pedido. Probá de nuevo en un momento.' }, { status: 500 });
    }
}
