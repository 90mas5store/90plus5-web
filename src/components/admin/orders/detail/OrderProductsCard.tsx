import { CARD } from '@/components/admin/surfaces';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import { formatLempiras } from '@/lib/accounting/report';
import OrderItemRow from './OrderItemRow';
import { isCancelledOrder, type OrderDetailItem } from './types';

interface OrderProductsCardProps {
    orderStatus: string;
    items: OrderDetailItem[];
    subtotal: number;
    onEditItem: (item: OrderDetailItem) => void;
}

export default function OrderProductsCard({ orderStatus, items, subtotal, onEditItem }: OrderProductsCardProps) {
    const units = items.reduce((sum, { quantity }) => sum + (Number(quantity) || 0), 0);
    return (
        <section className={CARD}>
            <SectionHeader title="Productos" count={units}>
                <span className="text-sm font-black text-white sm:text-base">{formatLempiras(subtotal)}</span>
            </SectionHeader>
            <ul className="divide-y divide-white/[0.06]">
                {items.map((item) => (
                    <OrderItemRow key={item.id} item={item} orderStatus={orderStatus} onEdit={isCancelledOrder(orderStatus) ? undefined : () => onEditItem(item)} />
                ))}
            </ul>
        </section>
    );
}
