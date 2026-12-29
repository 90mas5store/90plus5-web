import { CARD } from '@/components/admin/surfaces';
import { formatLempiras } from '@/lib/accounting/report';

/** Lo vendido hoy, con la hora de Honduras. */
export default function TodayCard({ orders, sales }: { orders: number; sales: number }) {
    return (
        <section className={CARD}>
            <h2 className="text-sm text-neutral-400">Vendiste hoy</h2>
            <p className="mt-1 text-4xl font-black tracking-tight tabular-nums text-white">{formatLempiras(sales)}</p>
            <p className="mt-2 text-xs text-neutral-400 sm:text-sm">
                {orders === 0 && 'Todavía no hay pedidos hoy'}
                {orders === 1 && '1 pedido'}
                {orders > 1 && `${orders} pedidos · ${formatLempiras(sales / orders)} cada uno en promedio`}
            </p>
        </section>
    );
}
