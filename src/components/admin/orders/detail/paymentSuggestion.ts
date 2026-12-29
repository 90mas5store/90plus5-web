import type { PaymentSource } from '@/components/admin/orders/PaymentFields';
import type { QuickPaymentMethod } from '@/lib/config/paymentQuickPicks';
import { normalizeOrderStatus, type OrderDetailPayment, type OrderMoney } from './types';

function methodOf(method?: string | null): QuickPaymentMethod {
    const text = (method ?? '').toLowerCase();
    if (text.includes('efectivo')) return 'Efectivo';
    return text.includes('tarjeta') ? 'Tarjeta' : 'Transferencia';
}

/** Lo que el cliente ya dijo al subir su comprobante. */
export function suggestSource(payment: OrderDetailPayment | null): PaymentSource {
    const bank = payment?.notes?.match(/Banco:\s*([^|]+)/i)?.[1]?.trim() ?? '';
    return { method: methodOf(payment?.method), bank, reference: '' };
}

/** A qué etapa conviene pasar el pedido con este pago, si conviene. */
export function suggestStatus(status: string, target: string | null): string | null {
    if (target && target !== status) return target;
    const current = normalizeOrderStatus(status);
    if (current === 'pending_payment_50') return 'deposit_paid';
    return current === 'pending_second_payment' ? 'shipped_to_costumer' : null;
}

interface SuggestAmountOptions {
    status: string;
    target: string | null;
    payment: OrderDetailPayment | null;
    money: OrderMoney;
    deposit: number;
}

export function suggestAmount({ status, target, payment, money, deposit }: SuggestAmountOptions): number {
    if (payment && Number(payment.amount) > 0) return Number(payment.amount);
    const isDeposit = target === 'deposit_paid' || normalizeOrderStatus(status) === 'pending_payment_50';
    if (!isDeposit) return money.due;
    return money.due > 0 ? Math.min(deposit, money.due) : deposit;
}
