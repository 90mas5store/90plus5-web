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

export default async function OrdersPage({
    searchParams,
}: {
    searchParams?: { q?: string; page?: string; status?: string; startDate?: string; endDate?: string; tab?: string };
}) {
    const supabase = await createClient();
    const tab = parseOperacionesTab(searchParams?.tab);

    if (tab === 'camisas') {
        const { shirts, error } = await getPendingShirts(supabase);
        return <OperacionesHubClient content={<ShirtsView shirts={shirts} errorMessage={error} />} />;
    }
    // VIP y Analíticas cargan sus propios datos
    if (tab !== 'orders') return <OperacionesHubClient content={null} />;

    const queryTerm = (searchParams?.q || '').slice(0, 100);
    const statusFilter = searchParams?.status || '';
    const startDate = searchParams?.startDate || '';
    const endDate = searchParams?.endDate || '';
    const currentPage = Math.max(1, parseInt(searchParams?.page || '1', 10));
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
        query = query.gte('created_at', `${startDate}T00:00:00`);
    }
    if (endDate) {
        query = query.lte('created_at', `${endDate}T23:59:59`);
    }

    const [{ data: orders, error, count }, stageCounts] = await Promise.all([query, countOrdersByStage(supabase)]);

    const baseParams: Record<string, string> = {};
    if (queryTerm) baseParams.q = queryTerm;
    if (statusFilter) baseParams.status = statusFilter;
    if (startDate) baseParams.startDate = startDate;
    if (endDate) baseParams.endDate = endDate;

    const totalCount = count ?? 0;
    const totalPages = Math.ceil(totalCount / PAGE_SIZE);

    return (
        <OperacionesHubClient
            content={
                <OrdersView
                    orders={orders ?? []}
                    count={totalCount}
                    stageCounts={stageCounts}
                    currentPage={currentPage}
                    totalPages={totalPages}
                    from={from}
                    to={to}
                    baseParams={baseParams}
                    errorMessage={error?.message ?? null}
                />
            }
        />
    );
}
