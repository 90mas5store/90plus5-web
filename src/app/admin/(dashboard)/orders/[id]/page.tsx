import { createClient } from '@/lib/supabase/server';
import { VARIANT_COST_SELECT } from '@/lib/catalog/variantCost';
import { notFound } from 'next/navigation';
import OrderDetailWorkspace from '@/components/admin/orders/detail/OrderDetailWorkspace';
import type {
    OrderDetailData,
    OrderNoteItem,
    OrderStatusHistoryItem,
} from '@/components/admin/orders/detail/types';

export const dynamic = 'force-dynamic';

export default async function OrderDetailPage({ params }: { params: { id: string } }) {
    try {
        const supabase = await createClient();

        // 1️⃣ Fetch Order con items y pagos
        const { data: order, error } = await supabase
            .from('orders')
            .select(`
                *,
                order_items (
                    *,
                    products (name, image_url, teams(name)),
                    product_variants(version, ${VARIANT_COST_SELECT}),
                    sizes(label),
                    patches(name),
                    players(name, number)
                ),
                payments:payments!payments_order_id_fkey (*)
            `)
            .eq('id', params.id)
            .single();

        if (error || !order) {
            console.error('Order error:', error);
            return notFound();
        }

        // 2️⃣ Notas internas, historial de estados y usuario admin en paralelo
        const [notesRes, historyRes, userRes] = await Promise.all([
            supabase
                .from('order_notes')
                .select('*')
                .eq('order_id', params.id)
                .order('created_at', { ascending: false }),
            supabase
                .from('order_status_history')
                .select('*')
                .eq('order_id', params.id)
                .order('created_at', { ascending: false })
                .limit(25),
            supabase.auth.getUser(),
        ]);

        const orderNotes = (notesRes.data || []) as OrderNoteItem[];
        const statusHistory = (historyRes.data || []) as OrderStatusHistoryItem[];
        const adminEmail = userRes.data.user?.email || 'Admin';

        return (
            <OrderDetailWorkspace
                order={order as unknown as OrderDetailData}
                orderNotes={orderNotes}
                statusHistory={statusHistory}
                adminEmail={adminEmail}
            />
        );
    } catch (e: unknown) {
        const err = e instanceof Error ? e : new Error(String(e));
        console.error('CRITICAL ERROR IN ORDER DETAIL PAGE:', err);
        return (
            <div className="p-6 max-w-xl mx-auto mt-10 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-rose-400">
                <h1 className="text-lg font-black mb-3">Error al cargar el pedido</h1>
                <p className="text-xs font-mono bg-black/40 p-4 rounded-xl overflow-auto whitespace-pre-wrap">
                    {err.message}
                </p>
            </div>
        );
    }
}
