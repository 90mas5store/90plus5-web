import { getStoreDayEndIso, getStoreDayStartIso } from '@/lib/analytics/timezone';
import { createClient } from '@/lib/supabase/server';
import { OperacionesHubClient } from '@/components/admin/operaciones/OperacionesHubClient';
import { OrdersView } from '@/components/admin/operaciones/OrdersView';
import ShirtsView from '@/components/admin/camisas/ShirtsView';
import { parseOperacionesTab } from '@/components/admin/operaciones/types';
import { resolveStatusFilter } from '@/lib/config/orderStatus';
import { getPendingShirts } from '@/lib/orders/pendingShirts.server';
import { countOrdersByStage } from '@/lib/orders/stageCounts.server';
import { buildOrderSearchFilter } from '@/lib/orders/orderSearch';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 25;

const dayOf = (raw?: string) => (raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : '');

export default async function OrdersPage({
    searchParams,
}: {
    searchParams: Promise<{ q?: string; page?: string; status?: string; startDate?: string; endDate?: string; tab?: string }>;
}) {
    const filters = await searchParams;
    const supabase = await createClient();
    const tab = parseOperacionesTab(filters.tab);

    if (tab === 'camisas') {
        const { shirts, error } = await getPendingShirts(supabase);
        return <OperacionesHubClient content={<ShirtsView shirts={shirts} errorMessage={error} />} />;
    }
    // VIP y Analíticas cargan sus propios datos
    if (tab !== 'orders') return <OperacionesHubClient content={null} />;

    const queryTerm = (filters.q || '').slice(0, 100);
    const statusFilter = filters.status || '';
    const startDate = dayOf(filters.startDate);
    const endDate = dayOf(filters.endDate);
    const currentPage = Math.max(1, parseInt(filters.page || '1', 10) || 1);
    const from = (currentPage - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    let query = supabase
        .from('orders')
        .select('*', { count: 'exact' })
        .is('archived_at', null)
        .order('created_at', { ascending: false })
        .range(from, to);

    const searchFilter = buildOrderSearchFilter(queryTerm);
    if (searchFilter) {
        query = query.or(searchFilter);
    }
    const statuses = resolveStatusFilter(statusFilter);
    if (statuses) {
        query = query.in('status', statuses);
    }
    if (startDate) {
        query = query.gte('created_at', getStoreDayStartIso(startDate));
    }
    if (endDate) {
        query = query.lte('created_at', getStoreDayEndIso(endDate));
    }

    const [{ data: orders, error, count }, stageCounts] = await Promise.all([query, countOrdersByStage(supabase)]);

    const totalCount = count ?? 0;

    return (
        <OperacionesHubClient
            content={
                <OrdersView
                    orders={orders ?? []}
                    count={totalCount}
                    stageCounts={stageCounts}
                    page={currentPage}
                    totalPages={Math.ceil(totalCount / PAGE_SIZE)}
                    failed={!!error}
                />
            }
        />
    );
}
