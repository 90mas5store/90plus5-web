import { VARIANT_COST_SELECT } from '@/lib/catalog/variantCost';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const FULL_SELECT = `
    id,
    created_at,
    status,
    total_amount,
    subtotal,
    discount_amount,
    customer_name,
    sales_channel,
    fulfillment_type,
    order_items (
        quantity,
        unit_price,
        unit_cost,
        item_label,
        products (name, teams(name)),
        product_variants (${VARIANT_COST_SELECT})
    ),
    payments:payments!payments_order_id_fkey (
        amount,
        method,
        notes,
        status,
        type
    )
`;

const LEGACY_SELECT = `
    id,
    created_at,
    status,
    total_amount,
    subtotal,
    discount_amount,
    customer_name,
    order_items (
        quantity,
        unit_price,
        products (name, teams(name)),
        product_variants (${VARIANT_COST_SELECT})
    ),
    payments:payments!payments_order_id_fkey (
        amount,
        method,
        notes,
        status,
        type
    )
`;

const ALLOWED_CHANNELS = new Set(['web', 'whatsapp', 'instagram', 'presencial']);

export async function GET(request: NextRequest) {
    try {
        const supabase = await createClient();

        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
        }

        const searchParams = request.nextUrl.searchParams;
        const startDate = searchParams.get('startDate');
        const endDate = searchParams.get('endDate');
        const status = searchParams.get('status');
        const channel = searchParams.get('channel');

        if (!startDate || !endDate) {
            return NextResponse.json({ error: 'Fechas requeridas' }, { status: 400 });
        }

        const endDateAdjusted = new Date(endDate);
        endDateAdjusted.setHours(23, 59, 59, 999);
        const endIso = endDateAdjusted.toISOString();

        const buildQuery = (selectFields: string, applyChannelFilter: boolean) => {
            let q = supabase
                .from('orders')
                .select(selectFields)
                .gte('created_at', startDate)
                .lte('created_at', endIso);

            if (status && status !== 'all') {
                q = q.in('status', status.split(','));
            }
            if (applyChannelFilter && channel && channel !== 'all' && ALLOWED_CHANNELS.has(channel)) {
                q = q.eq('sales_channel', channel);
            }
            return q.order('created_at', { ascending: false });
        };

        let { data: orders, error } = await buildQuery(FULL_SELECT, true);

        // Resiliencia: si aún no se aplicó la migración `20261217_quick_sales.sql`, caer al select anterior
        if (error && (error.code === '42703' || error.message?.includes('does not exist'))) {
            const fallback = await buildQuery(LEGACY_SELECT, false);
            orders = fallback.data;
            error = fallback.error;
        }

        if (error) {
            console.error('[accounting] Supabase error:', error);
            return NextResponse.json({ error: error.message, details: error }, { status: 500 });
        }

        return NextResponse.json(orders || []);
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Error interno';
        return NextResponse.json({ error: errorMessage }, { status: 500 });
    }
}
