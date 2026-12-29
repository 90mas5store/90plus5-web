import { formatPaymentInstallmentLabel } from '@/lib/payments/paymentType';
import { VERIFIED_PAYMENT_STATUSES, type OrderDetailPayment } from './types';

const METHOD_LABELS: Record<string, string> = { paypal: 'PayPal', tarjeta: 'Tarjeta' };

export const paymentMethodLabel = (method?: string | null) => METHOD_LABELS[method ?? ''] ?? (method || 'Transferencia');

/** Los pagos del más viejo al más nuevo, cada uno con su nombre: anticipo, abono, saldo. */
export function describePayments(payments: OrderDetailPayment[], totalAmount: number, verifiedPaidSum: number) {
    const sorted = [...payments].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    const verifiedCount = sorted.filter(({ status }) => VERIFIED_PAYMENT_STATUSES.includes(status)).length;
    let verifiedIndex = 0;
    let cumulative = 0;
    return sorted.map((payment) => {
        const amount = Number(payment.amount) || 0;
        const isVerified = VERIFIED_PAYMENT_STATUSES.includes(payment.status);
        if (isVerified) {
            verifiedIndex += 1;
            cumulative = Math.round((cumulative + amount) * 100) / 100;
        }
        const label = formatPaymentInstallmentLabel({
            type: payment.type,
            status: payment.status,
            amount,
            totalAmount,
            verifiedIndex,
            verifiedCount,
            cumulativeVerifiedAfter: cumulative,
            verifiedPaidSum,
            isVerified,
        });
        return { payment, label };
    });
}
