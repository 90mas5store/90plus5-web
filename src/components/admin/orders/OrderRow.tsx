import { MessageCircle } from 'lucide-react';
import OrderStatusBadge from '@/components/admin/OrderStatusBadge';
import IconButton from '@/components/admin/ui/IconButton';
import ListRow from '@/components/admin/ui/ListRow';
import { formatLempiras } from '@/lib/accounting/report';
import { orderPath } from '@/lib/config/routes';
import { getSalesChannelLabel, isImmediateFulfillment } from '@/lib/config/salesChannels';
import { orderRef, orderWhatsAppUrl } from '@/lib/orders/customerWhatsApp';
import { formatShortDate } from '@/lib/utils';

export interface OrderSummary {
    id: string;
    customer_name?: string | null;
    customer_phone?: string | null;
    shipping_municipality?: string | null;
    shipping_department?: string | null;
    status: string;
    total_amount?: number | null;
    created_at: string;
    sales_channel?: string | null;
    fulfillment_type?: string | null;
}

/** Un pedido en cualquier lista: Inicio y Pedidos muestran la misma fila. */
export default function OrderRow({ order }: { order: OrderSummary }) {
    const name = order.customer_name || 'Cliente sin nombre';
    const chat = orderWhatsAppUrl(order);
    const bySeller = !!order.sales_channel && order.sales_channel !== 'web';
    return (
        <ListRow
            href={orderPath(order.id)}
            title={name}
            badge={<OrderStatusBadge status={order.status} />}
            details={[
                `#${orderRef(order.id)}`,
                formatShortDate(order.created_at),
                [order.shipping_municipality, order.shipping_department].filter(Boolean).join(', '),
                bySeller && getSalesChannelLabel(order.sales_channel),
                bySeller && isImmediateFulfillment(order.fulfillment_type) && 'Entrega inmediata',
            ]}
            value={formatLempiras(Number(order.total_amount) || 0)}
        >
            {chat && <IconButton icon={MessageCircle} label={`Escribir a ${name} por WhatsApp`} href={chat} />}
        </ListRow>
    );
}
