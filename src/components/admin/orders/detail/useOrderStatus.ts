'use client';

import { useState } from 'react';
import { updateOrderStatus } from '@/app/admin/actions';
import { useOrderPolicy } from '@/context/OrderPolicyContext';
import useToastMessage from '@/hooks/useToastMessage';
import { calcDeposit } from '@/lib/config/orderPolicy';
import { getStatusLabel } from '@/lib/config/orderStatus';
import { isImmediateFulfillment } from '@/lib/config/salesChannels';
import type { OrderDetailData, OrderMoney } from './types';

interface UseOrderStatusOptions {
    order: OrderDetailData;
    money: OrderMoney;
    onPay: (targetStatus?: string) => void;
    onUpdated: () => void;
}

/** Cambia la etapa del pedido. Si esa etapa necesita un pago que falta, primero pide registrarlo. */
export function useOrderStatus({ order, money, onPay, onUpdated }: UseOrderStatusOptions) {
    const toast = useToastMessage();
    const policy = useOrderPolicy();
    const [busy, setBusy] = useState(false);

    const needsPayment = (status: string) => {
        if (money.settled) return false;
        if (status === 'deposit_paid') return money.paid < (order.deposit_amount || calcDeposit(money.total, policy)) - 1;
        return status === 'shipped_to_costumer' && !isImmediateFulfillment(order.fulfillment_type);
    };

    const moveTo = async (status: string) => {
        if (busy || status === order.status) return;
        if (needsPayment(status)) {
            onPay(status);
            return;
        }
        setBusy(true);
        try {
            const result = await updateOrderStatus(order.id, status);
            if (!result.success) {
                toast.error(result.error || 'No se pudo cambiar la etapa');
                return;
            }
            toast.success(`Ahora está en «${getStatusLabel(status)}» y le avisamos al cliente`);
            onUpdated();
        } catch {
            toast.error('Se cortó la conexión. Revisá la etapa antes de probar de nuevo.');
        } finally {
            setBusy(false);
        }
    };

    return { busy, moveTo };
}
