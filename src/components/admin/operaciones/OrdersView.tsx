import OrderFilters from '@/components/admin/orders/OrderFilters';
import OrderPager from '@/components/admin/orders/OrderPager';
import OrderRow, { type OrderSummary } from '@/components/admin/orders/OrderRow';
import OrderStageTabs from '@/components/admin/orders/OrderStageTabs';
import { CARD } from '@/components/admin/surfaces';
import { ListEmpty } from '@/components/admin/ui/ListState';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import type { StageCounts } from '@/lib/orders/stageCounts.server';

interface OrdersViewProps {
    orders: OrderSummary[];
    /** Cuántos cumplen los filtros, en todas las páginas. */
    count: number;
    stageCounts: StageCounts;
    page: number;
    totalPages: number;
    failed?: boolean;
}

export function OrdersView({ orders, count, stageCounts, page, totalPages, failed }: OrdersViewProps) {
    return (
        <div className="space-y-4 sm:space-y-6">
            <OrderStageTabs counts={stageCounts} />
            <section className={CARD}>
                <SectionHeader title="Pedidos" count={failed ? undefined : count} />
                <OrderFilters />
                {failed && <ListEmpty title="No se pudieron cargar los pedidos">Actualizá la página para probar de nuevo.</ListEmpty>}
                {!failed && orders.length === 0 && <ListEmpty title="Ningún pedido con esos filtros">Probá con otra etapa o con otra búsqueda.</ListEmpty>}
                <ul className="divide-y divide-white/[0.06]">
                    {orders.map((order) => (
                        <OrderRow key={order.id} order={order} />
                    ))}
                </ul>
                <OrderPager page={page} totalPages={totalPages} />
            </section>
        </div>
    );
}
