/**
 * Valores válidos del enum PostgreSQL `public.payment_type` en Supabase.
 * La base de datos únicamente acepta:
 * - `'deposit'`: anticipo inicial o abono parcial (queda saldo pendiente)
 * - `'final'`: pago completo del 100% o liquidación final que salda el pedido
 */
export const DB_PAYMENT_TYPES = ['deposit', 'final'] as const;

export type DbPaymentType = (typeof DB_PAYMENT_TYPES)[number];

/**
 * Resuelve el valor seguro para `payments.type` respetando el enum `public.payment_type`.
 */
export function resolveDbPaymentType(params: { isFullSettlement: boolean }): DbPaymentType {
    return params.isFullSettlement ? 'final' : 'deposit';
}

export interface PaymentInstallmentLabelParams {
    type?: string | null;
    status?: string | null;
    amount: number;
    totalAmount: number;
    verifiedIndex: number;
    verifiedCount: number;
    cumulativeVerifiedAfter?: number;
    verifiedPaidSum?: number;
    isVerified: boolean;
}

/**
 * Genera una etiqueta humana coherente para un movimiento de pago en el historial del pedido.
 * Compatible tanto con los valores del enum actual (`deposit` | `final`) como con valores legacy (`full` | `remaining`).
 */
export function formatPaymentInstallmentLabel({
    type,
    status,
    amount,
    totalAmount,
    verifiedIndex,
    verifiedCount,
    cumulativeVerifiedAfter,
    verifiedPaidSum = 0,
    isVerified,
}: PaymentInstallmentLabelParams): string {
    const normalizedType = (type || '').toLowerCase();
    const coversWholeOrder = totalAmount > 0 && amount >= totalAmount - 0.01;

    if (normalizedType === 'full') {
        return 'Pago Total (100%)';
    }

    if (isVerified) {
        if (verifiedIndex === 1 && coversWholeOrder) {
            return 'Pago Total (100%)';
        }
        if (verifiedIndex <= 1) {
            return 'Anticipo';
        }
        const reachedTotal =
            typeof cumulativeVerifiedAfter === 'number' &&
            totalAmount > 0 &&
            cumulativeVerifiedAfter >= totalAmount - 0.01;
        if (normalizedType === 'final' || reachedTotal) {
            return `Pago Final · Abono #${verifiedIndex}`;
        }
        return `Abono #${verifiedIndex}`;
    }

    if (status === 'pending') {
        if (verifiedCount === 0) {
            return coversWholeOrder ? 'Pago Total (100%)' : 'Comprobante';
        }
        const wouldLiquidate = totalAmount > 0 && verifiedPaidSum + amount >= totalAmount - 0.01;
        if (normalizedType === 'final' || wouldLiquidate) {
            return 'Pago Final';
        }
        return `Abono #${verifiedCount + 1}`;
    }

    if (coversWholeOrder) return 'Pago Total (100%)';
    if (normalizedType === 'final') return 'Pago Final';
    if (normalizedType === 'deposit') return verifiedCount > 0 ? 'Abono' : 'Anticipo';
    return 'Abono';
}
