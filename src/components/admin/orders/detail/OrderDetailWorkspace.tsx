'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import EditItemPriceSheet from './EditItemPriceSheet';
import EditShippingSheet from './EditShippingSheet';
import OrderActivityTabs from './OrderActivityTabs';
import OrderArchiveCard from './OrderArchiveCard';
import OrderCustomerCard from './OrderCustomerCard';
import OrderDetailHeader from './OrderDetailHeader';
import OrderFinancialCard from './OrderFinancialCard';
import OrderProductsCard from './OrderProductsCard';
import RecordPaymentSheet from './RecordPaymentSheet';
import { getOrderMoney, isCancelledOrder, type OrderDetailData, type OrderDetailItem, type OrderDetailPayment, type OrderNoteItem, type OrderStatusHistoryItem } from './types';

interface OrderDetailWorkspaceProps {
    order: OrderDetailData;
    orderNotes: OrderNoteItem[];
    statusHistory: OrderStatusHistoryItem[];
    adminEmail: string;
}

type OpenSheet =
    | { kind: 'payment'; target: string | null; payment: OrderDetailPayment | null }
    | { kind: 'item'; item: OrderDetailItem }
    | { kind: 'shipping' }
    | null;

export default function OrderDetailWorkspace({ order, orderNotes, statusHistory, adminEmail }: OrderDetailWorkspaceProps) {
    const router = useRouter();
    const [sheet, setSheet] = useState<OpenSheet>(null);
    const money = getOrderMoney(order);
    const refresh = () => router.refresh();
    const close = () => setSheet(null);

    return (
        <div className="mx-auto max-w-7xl space-y-4 sm:space-y-6">
            <OrderDetailHeader
                order={order}
                money={money}
                onPay={(target = null) => setSheet({ kind: 'payment', target, payment: null })}
                onUpdated={refresh}
            />
            {/* En el celular va primero lo que decide el siguiente paso: el cobro */}
            <div className="grid items-start gap-4 sm:gap-6 lg:grid-cols-12">
                <div className="space-y-4 sm:space-y-6 lg:order-2 lg:col-span-5">
                    <OrderFinancialCard
                        money={money}
                        payments={order.payments || []}
                        cancelled={isCancelledOrder(order.status)}
                        onVerify={(payment) => setSheet({ kind: 'payment', target: null, payment })}
                        onEditShipping={() => setSheet({ kind: 'shipping' })}
                        onUpdated={refresh}
                    />
                    <OrderCustomerCard order={order} />
                </div>
                <div className="space-y-4 sm:space-y-6 lg:col-span-7">
                    <OrderProductsCard
                        orderStatus={order.status}
                        items={order.order_items || []}
                        subtotal={money.subtotal}
                        onEditItem={(item) => setSheet({ kind: 'item', item })}
                    />
                    <OrderActivityTabs orderId={order.id} notes={orderNotes} history={statusHistory} adminEmail={adminEmail} />
                    <OrderArchiveCard orderId={order.id} archivedAt={order.archived_at} archivedBy={order.archived_by} />
                </div>
            </div>
            {sheet?.kind === 'payment' && (
                <RecordPaymentSheet order={order} money={money} target={sheet.target} payment={sheet.payment} onClose={close} onSaved={refresh} />
            )}
            {sheet?.kind === 'item' && <EditItemPriceSheet orderId={order.id} item={sheet.item} money={money} onClose={close} onSaved={refresh} />}
            {sheet?.kind === 'shipping' && <EditShippingSheet orderId={order.id} money={money} onClose={close} onSaved={refresh} />}
        </div>
    );
}
