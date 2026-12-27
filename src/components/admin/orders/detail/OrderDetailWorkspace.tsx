'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import OrderDetailHeader from './OrderDetailHeader';
import OrderFinancialCard from './OrderFinancialCard';
import OrderProductsCard from './OrderProductsCard';
import OrderCustomerCard from './OrderCustomerCard';
import OrderActivityTabs from './OrderActivityTabs';
import OrderDangerZone from './OrderDangerZone';
import RecordPaymentSheet from './RecordPaymentSheet';
import EditItemPriceSheet from './EditItemPriceSheet';
import EditShippingSheet from './EditShippingSheet';
import {
    OrderDetailData,
    OrderDetailItem,
    OrderDetailPayment,
    OrderNoteItem,
    OrderStatusHistoryItem,
    VERIFIED_PAYMENT_STATUSES,
} from './types';

export interface OrderDetailWorkspaceProps {
    order: OrderDetailData;
    orderNotes: OrderNoteItem[];
    statusHistory: OrderStatusHistoryItem[];
    adminEmail: string;
}

export default function OrderDetailWorkspace({
    order,
    orderNotes,
    statusHistory,
    adminEmail,
}: OrderDetailWorkspaceProps) {
    const router = useRouter();

    const [paymentSheetState, setPaymentSheetState] = useState<{
        isOpen: boolean;
        forcedTargetStatus: string | null;
        paymentToVerify: OrderDetailPayment | null;
    }>({
        isOpen: false,
        forcedTargetStatus: null,
        paymentToVerify: null,
    });

    const [editingPriceItem, setEditingPriceItem] = useState<OrderDetailItem | null>(null);
    const [editingShipping, setEditingShipping] = useState(false);

    const handleRefresh = useCallback(() => {
        router.refresh();
    }, [router]);

    const verifiedPaidSum = Math.round(
        (order.payments || [])
            .filter((p) => VERIFIED_PAYMENT_STATUSES.includes(p.status))
            .reduce((sum, p) => sum + (Number(p.amount) || 0), 0) * 100
    ) / 100;

    const subtotal = Number(order.subtotal) || 0;
    const discountAmount = Number(order.discount_amount) || 0;
    const totalAmount = Number(order.total_amount) || 0;
    const shippingCost = Math.max(0, Math.round((totalAmount + discountAmount - subtotal) * 100) / 100);
    const remainingBalance = Math.max(0, Math.round((totalAmount - verifiedPaidSum) * 100) / 100);
    const overpaidAmount = verifiedPaidSum > totalAmount + 0.01
        ? Math.round((verifiedPaidSum - totalAmount) * 100) / 100
        : 0;

    const openPaymentSheet = (opts?: {
        forcedTargetStatus?: string | null;
        paymentToVerify?: OrderDetailPayment | null;
    }) => {
        setPaymentSheetState({
            isOpen: true,
            forcedTargetStatus: opts?.forcedTargetStatus ?? null,
            paymentToVerify: opts?.paymentToVerify ?? null,
        });
    };

    const closePaymentSheet = () => {
        setPaymentSheetState((prev) => ({ ...prev, isOpen: false }));
    };

    return (
        <div className="max-w-7xl mx-auto pb-20 sm:pb-24 space-y-4 sm:space-y-6 relative">
            {/* Hero Header Homologado + Dual Badges + Stepper + Acciones Rápidas */}
            <OrderDetailHeader
                order={order}
                verifiedPaidSum={verifiedPaidSum}
                remainingBalance={remainingBalance}
                overpaidAmount={overpaidAmount}
                onOpenPaymentSheet={(opts) => openPaymentSheet(opts)}
                onOrderUpdated={handleRefresh}
            />

            {/* Grid Mobile-First → Desktop Balanceado 7/5 (100% position: relative)
                Móvil: Centro de Pagos → Productos → Cliente y Envío → Actividad → Peligro
                PC:    Izq (7 cols): Productos + Actividad + Peligro
                       Der (5 cols): Centro de Pagos + Cliente y Envío */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
                {/* 1. Móvil primero · PC arriba-derecha (5 cols) */}
                <div className="lg:col-span-5 lg:col-start-8 lg:row-start-1">
                    <OrderFinancialCard
                        orderStatus={order.status}
                        subtotal={subtotal}
                        discountAmount={discountAmount}
                        shippingCost={shippingCost}
                        totalAmount={totalAmount}
                        verifiedPaidSum={verifiedPaidSum}
                        remainingBalance={remainingBalance}
                        overpaidAmount={overpaidAmount}
                        payments={order.payments || []}
                        onOpenNewPayment={() => openPaymentSheet()}
                        onOpenVerifyPayment={(payment) => openPaymentSheet({ paymentToVerify: payment })}
                        onEditShipping={() => setEditingShipping(true)}
                        onPaymentUpdated={handleRefresh}
                    />
                </div>

                {/* 2. Móvil segundo · PC arriba-izquierda (7 cols) */}
                <div className="lg:col-span-7 lg:col-start-1 lg:row-start-1">
                    <OrderProductsCard
                        orderStatus={order.status}
                        items={order.order_items || []}
                        subtotal={subtotal}
                        onEditItemPrice={(item) => setEditingPriceItem(item)}
                    />
                </div>

                {/* 3. Móvil tercero · PC abajo-derecha (5 cols) */}
                <div className="lg:col-span-5 lg:col-start-8 lg:row-start-2">
                    <OrderCustomerCard
                        order={order}
                        remainingBalance={remainingBalance}
                        shippingCost={shippingCost}
                        onEditShipping={() => setEditingShipping(true)}
                    />
                </div>

                {/* 4. Móvil cuarto/quinto · PC abajo-izquierda (7 cols) */}
                <div className="lg:col-span-7 lg:col-start-1 lg:row-start-2 space-y-4 sm:space-y-6">
                    <OrderActivityTabs
                        orderId={order.id}
                        initialNotes={orderNotes}
                        statusHistory={statusHistory}
                        adminEmail={adminEmail}
                    />
                    <OrderDangerZone
                        orderId={order.id}
                        orderRef={order.id.slice(0, 8).toUpperCase()}
                    />
                </div>
            </div>

            {/* Bottom Sheet / Modal de Registro de Pago / Abonos Ilimitados */}
            <RecordPaymentSheet
                isOpen={paymentSheetState.isOpen}
                onClose={closePaymentSheet}
                onSuccess={handleRefresh}
                orderId={order.id}
                currentStatus={order.status}
                totalAmount={totalAmount}
                depositAmount={order.deposit_amount}
                verifiedPaidSum={verifiedPaidSum}
                forcedTargetStatus={paymentSheetState.forcedTargetStatus}
                paymentToVerify={paymentSheetState.paymentToVerify}
            />

            {/* Bottom Sheet / Modal de Ajuste Comercial de Precio por Camisa */}
            <EditItemPriceSheet
                isOpen={Boolean(editingPriceItem)}
                onClose={() => setEditingPriceItem(null)}
                onSuccess={handleRefresh}
                orderId={order.id}
                item={editingPriceItem}
                currentTotal={totalAmount}
                verifiedPaidSum={verifiedPaidSum}
            />

            {/* Bottom Sheet / Modal de Ajuste de Costo de Envío */}
            <EditShippingSheet
                isOpen={editingShipping}
                onClose={() => setEditingShipping(false)}
                onSuccess={handleRefresh}
                orderId={order.id}
                currentShippingCost={shippingCost}
                currentTotal={totalAmount}
                verifiedPaidSum={verifiedPaidSum}
                destinationLabel={
                    [order.shipping_municipality, order.shipping_department].filter(Boolean).join(', ') ||
                    order.shipping_address ||
                    'Retiro en persona'
                }
            />
        </div>
    );
}
