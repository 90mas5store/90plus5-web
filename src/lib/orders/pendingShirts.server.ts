import type { SupabaseClient } from '@supabase/supabase-js';
import { buildPendingShirts, PENDING_SHIRT_STATUSES, type PendingOrderRow, type PendingShirt } from './pendingShirts';

const SELECT = `
    id, status, created_at, customer_name, total_amount,
    payments:payments!payments_order_id_fkey (amount, status),
    order_items (
        id, quantity, received_quantity, item_label, personalization_type, custom_name, custom_number,
        products (id, name, season, image_url, teams (name)),
        product_variants (version),
        sizes (label, sort_order),
        patches (name),
        players (name, number)
    )
`;

/** Camisas vendidas que todavía no salen hacia el cliente. Sin pedidos archivados ni cancelados. */
export async function getPendingShirts(supabase: SupabaseClient): Promise<{ shirts: PendingShirt[]; error: string | null }> {
    const { data, error } = await supabase
        .from('orders')
        .select(SELECT)
        .is('archived_at', null)
        .in('status', PENDING_SHIRT_STATUSES)
        .order('created_at', { ascending: true });
    return { shirts: buildPendingShirts((data ?? []) as unknown as PendingOrderRow[]), error: error?.message ?? null };
}
