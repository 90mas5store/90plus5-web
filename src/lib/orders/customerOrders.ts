import { createAdminClient } from '@/lib/supabase/admin';
import { customerStatusName } from './customerStatus';

export interface CustomerOrder {
    id: string;
    code: string;
    date: string;
    status: string;
    total: number;
    items: Array<{ key: string; name: string; detail: string; image: string | null; reorderHref: string | null }>;
}

interface OrderRow {
    id: string;
    created_at: string;
    status: string;
    total_amount: number | null;
    order_items: Array<{
        id: string;
        quantity: number | null;
        item_label: string | null;
        custom_name: string | null;
        custom_number: number | null;
        products: { name: string; slug: string | null; image_url: string | null; active: boolean; deleted_at: string | null; teams: { name: string } | null } | null;
        sizes: { label: string } | null;
        players: { name: string; number: number | null } | null;
    }>;
}

/** Los correos viejos pueden tener mayúsculas: se compara sin distinguirlas y sin comodines. */
const exactIgnoreCase = (email: string) => email.replace(/[\\%_]/g, '\\$&');

export async function hasOrders(email: string): Promise<boolean> {
    const { data, error } = await createAdminClient()
        .from('orders')
        .select('id')
        .ilike('customer_email', exactIgnoreCase(email))
        .is('archived_at', null)
        .limit(1);
    if (error) throw new Error(error.message);
    return (data ?? []).length > 0;
}

export async function getCustomerOrders(email: string): Promise<CustomerOrder[]> {
    const { data, error } = await createAdminClient()
        .from('orders')
        .select(`
            id, created_at, status, total_amount,
            order_items (
                id, quantity, item_label, custom_name, custom_number,
                products (name, slug, image_url, active, deleted_at, teams (name)),
                sizes (label),
                players (name, number)
            )
        `)
        .ilike('customer_email', exactIgnoreCase(email))
        .is('archived_at', null)
        .order('created_at', { ascending: false })
        .limit(50);
    if (error) throw new Error(error.message);

    return (data as unknown as OrderRow[]).map((order) => ({
        id: order.id,
        code: order.id.slice(0, 8).toUpperCase(),
        date: order.created_at,
        status: customerStatusName(order.status),
        total: Number(order.total_amount ?? 0),
        items: order.order_items.map((item) => {
            const product = item.products;
            const dorsal = item.players ? [item.players.number, item.players.name] : [item.custom_number, item.custom_name];
            const dorsalText = dorsal.filter((part) => part !== null && part !== '').join(' ');
            return {
                key: item.id,
                name: product ? [product.teams?.name, product.name].filter(Boolean).join(' · ') : item.item_label || 'Artículo',
                detail: [item.sizes && `Talla ${item.sizes.label}`, dorsalText && `Dorsal ${dorsalText}`, `x${item.quantity ?? 1}`]
                    .filter(Boolean)
                    .join(' · '),
                image: product?.image_url ?? null,
                reorderHref: product?.active && !product.deleted_at && product.slug ? `/producto/${product.slug}` : null,
            };
        }),
    }));
}
