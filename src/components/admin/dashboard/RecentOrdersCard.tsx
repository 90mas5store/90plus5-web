import Link from 'next/link';
import OrderRow, { type OrderSummary } from '@/components/admin/orders/OrderRow';
import { CARD } from '@/components/admin/surfaces';
import { ListEmpty } from '@/components/admin/ui/ListState';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import { TEXT_BUTTON } from '@/components/admin/ui/styles';
import { ADMIN_ROUTES } from '@/lib/config/routes';

export default function RecentOrdersCard({ orders }: { orders: OrderSummary[] }) {
    return (
        <section className={CARD}>
            <SectionHeader title="Últimos pedidos">
                <Link href={ADMIN_ROUTES.orders} className={`${TEXT_BUTTON} -my-3`}>
                    Ver todos
                </Link>
            </SectionHeader>
            {orders.length === 0 ? (
                <ListEmpty title="Todavía no hay pedidos" />
            ) : (
                <ul className="divide-y divide-white/[0.06]">
                    {orders.map((order) => (
                        <OrderRow key={order.id} order={order} />
                    ))}
                </ul>
            )}
        </section>
    );
}
