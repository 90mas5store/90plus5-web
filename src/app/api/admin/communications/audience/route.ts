import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth/requireAdminApi';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import type {
    ActiveCouponOption,
    AudienceCustomerRow,
    AudienceOrderRow,
    AudiencePayload,
} from '@/lib/communications/types';

export const dynamic = 'force-dynamic';

interface OrderItemSummaryRaw {
    quantity: number | null;
    item_label: string | null;
    products?: { name?: string | null } | { name?: string | null }[] | null;
}

function getProductName(item: OrderItemSummaryRaw): string {
    if (item.item_label) return item.item_label;
    if (!item.products) return 'Camiseta';
    if (Array.isArray(item.products)) {
        return item.products[0]?.name || 'Camiseta';
    }
    return item.products.name || 'Camiseta';
}

export async function GET() {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    try {
        const authClient = await createClient();
        const {
            data: { user },
        } = await authClient.auth.getUser();

        const supabase = createAdminClient();

        const todayStart = new Date();
        todayStart.setUTCHours(0, 0, 0, 0);

        const [ordersRes, couponsRes, unsubRes, sentTodayRes] = await Promise.all([
            supabase
                .from('orders')
                .select(
                    `
                    id,
                    created_at,
                    status,
                    customer_name,
                    customer_email,
                    customer_phone,
                    total_amount,
                    fulfillment_type,
                    order_items (
                        quantity,
                        item_label,
                        products ( name )
                    )
                `
                )
                .is('archived_at', null)
                .order('created_at', { ascending: false })
                .limit(1000),
            supabase
                .from('discount_codes')
                .select('id, code, description, discount_pct, expires_at, active')
                .eq('active', true)
                .order('created_at', { ascending: false })
                .limit(50),
            supabase.from('email_unsubscribes').select('email'),
            supabase
                .from('email_campaign_recipients')
                .select('id', { count: 'exact', head: true })
                .eq('status', 'sent')
                .gte('sent_at', todayStart.toISOString()),
        ]);

        if (ordersRes.error) {
            return NextResponse.json({ error: ordersRes.error.message }, { status: 500 });
        }

        const unsubscribedSet = new Set<string>(
            (unsubRes.data || []).map((row: { email: string }) => row.email.trim().toLowerCase())
        );

        const nowMs = Date.now();
        const msPerWeek = 7 * 24 * 60 * 60 * 1000;

        const orderRows: AudienceOrderRow[] = [];
        const customerMap = new Map<
            string,
            {
                email: string;
                name: string;
                phone: string;
                totalOrders: number;
                totalJerseys: number;
                totalSpent: number;
                lastOrderDate: string;
            }
        >();

        for (const raw of ordersRes.data || []) {
            const rawEmail = (raw.customer_email || '').trim().toLowerCase();
            if (!rawEmail) continue;

            const statusLower = (raw.status || '').toLowerCase();
            const isCancelled = statusLower === 'cancelled';

            const items = (raw.order_items || []) as OrderItemSummaryRaw[];
            const itemCount = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
            const itemLabels = items
                .slice(0, 2)
                .map((item) => {
                    const qty = Number(item.quantity) || 1;
                    const label = getProductName(item);
                    return qty > 1 ? `${qty}× ${label}` : label;
                });
            const extraCount = items.length > 2 ? ` +${items.length - 2}` : '';
            const itemsSummary =
                itemLabels.length > 0 ? `${itemLabels.join(', ')}${extraCount}` : 'Sin detalle';

            const createdMs = new Date(raw.created_at).getTime();
            const weeksElapsed = Number.isFinite(createdMs)
                ? Math.max(0, Math.floor((nowMs - createdMs) / msPerWeek))
                : 0;

            orderRows.push({
                id: raw.id,
                createdAt: raw.created_at,
                status: raw.status,
                customerName: raw.customer_name || 'Cliente',
                customerEmail: rawEmail,
                customerPhone: raw.customer_phone || '',
                totalAmount: Number(raw.total_amount) || 0,
                fulfillmentType: raw.fulfillment_type || 'preorder',
                weeksElapsed,
                itemsSummary,
                itemCount,
                isUnsubscribed: unsubscribedSet.has(rawEmail),
            });

            if (isCancelled) continue;

            const existing = customerMap.get(rawEmail);
            const spent = Number(raw.total_amount) || 0;
            if (existing) {
                existing.totalOrders += 1;
                existing.totalJerseys += itemCount;
                existing.totalSpent += spent;
                if (new Date(raw.created_at) > new Date(existing.lastOrderDate)) {
                    existing.lastOrderDate = raw.created_at;
                }
                if (!existing.phone && raw.customer_phone) existing.phone = raw.customer_phone;
                if (existing.name === 'Cliente' && raw.customer_name) {
                    existing.name = raw.customer_name;
                }
            } else {
                customerMap.set(rawEmail, {
                    email: rawEmail,
                    name: raw.customer_name || 'Cliente',
                    phone: raw.customer_phone || '',
                    totalOrders: 1,
                    totalJerseys: itemCount,
                    totalSpent: spent,
                    lastOrderDate: raw.created_at,
                });
            }
        }

        const customers: AudienceCustomerRow[] = Array.from(customerMap.values())
            .map((c) => {
                let loyaltyTier: AudienceCustomerRow['loyaltyTier'] = 'STARTER_FAN';
                if (c.totalJerseys >= 5) loyaltyTier = 'VIP_LEGEND';
                else if (c.totalJerseys >= 3) loyaltyTier = 'LOYAL_FAN';

                return {
                    ...c,
                    loyaltyTier,
                    isUnsubscribed: unsubscribedSet.has(c.email),
                };
            })
            .sort((a, b) => b.totalSpent - a.totalSpent);

        const nowIso = new Date().toISOString();
        const coupons: ActiveCouponOption[] = (couponsRes.data || [])
            .filter((c: { expires_at: string | null }) => !c.expires_at || c.expires_at > nowIso)
            .map((c: {
                id: string;
                code: string;
                description: string | null;
                discount_pct: number;
                expires_at: string | null;
            }) => ({
                id: c.id,
                code: c.code,
                description: c.description,
                discountPct: Number(c.discount_pct) || 0,
                expiresAt: c.expires_at,
            }));

        const payload: AudiencePayload = {
            orders: orderRows,
            customers,
            coupons,
            sentTodayCount: sentTodayRes.count ?? 0,
            unsubscribedCount: unsubscribedSet.size,
            adminEmail: user?.email || '',
        };

        return NextResponse.json(payload);
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Error cargando audiencia';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
