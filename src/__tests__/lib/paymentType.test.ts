import { describe, it, expect } from 'vitest';
import {
    DB_PAYMENT_TYPES,
    resolveDbPaymentType,
    formatPaymentInstallmentLabel,
} from '@/lib/payments/paymentType';
import { isDepositOrder } from '@/lib/analytics/ordersAggregator';

describe('paymentType helper (enum public.payment_type)', () => {
    it('solo expone los valores admitidos por PostgreSQL (deposit y final)', () => {
        expect(DB_PAYMENT_TYPES).toEqual(['deposit', 'final']);
    });

    it('resuelve `final` cuando el pago liquida el saldo (pago total 100% o abono final)', () => {
        expect(resolveDbPaymentType({ isFullSettlement: true })).toBe('final');
    });

    it('resuelve `deposit` cuando queda saldo pendiente (anticipo 50% o abono parcial)', () => {
        expect(resolveDbPaymentType({ isFullSettlement: false })).toBe('deposit');
    });

    it('etiqueta correctamente pago total 100%, anticipo, abono intermedio y pago final', () => {
        // 1er pago verificado que cubre el 100% -> Pago Total (100%)
        expect(
            formatPaymentInstallmentLabel({
                type: 'final',
                status: 'verified',
                amount: 1650,
                totalAmount: 1650,
                verifiedIndex: 1,
                verifiedCount: 1,
                cumulativeVerifiedAfter: 1650,
                verifiedPaidSum: 1650,
                isVerified: true,
            })
        ).toBe('Pago Total (100%)');

        // 1er pago verificado parcial -> Anticipo
        expect(
            formatPaymentInstallmentLabel({
                type: 'deposit',
                status: 'verified',
                amount: 825,
                totalAmount: 1650,
                verifiedIndex: 1,
                verifiedCount: 3,
                cumulativeVerifiedAfter: 825,
                verifiedPaidSum: 1650,
                isVerified: true,
            })
        ).toBe('Anticipo');

        // 2do pago verificado parcial -> Abono #2
        expect(
            formatPaymentInstallmentLabel({
                type: 'deposit',
                status: 'verified',
                amount: 400,
                totalAmount: 1650,
                verifiedIndex: 2,
                verifiedCount: 3,
                cumulativeVerifiedAfter: 1225,
                verifiedPaidSum: 1650,
                isVerified: true,
            })
        ).toBe('Abono #2');

        // 3er pago verificado que salda -> Pago Final · Abono #3
        expect(
            formatPaymentInstallmentLabel({
                type: 'final',
                status: 'verified',
                amount: 425,
                totalAmount: 1650,
                verifiedIndex: 3,
                verifiedCount: 3,
                cumulativeVerifiedAfter: 1650,
                verifiedPaidSum: 1650,
                isVerified: true,
            })
        ).toBe('Pago Final · Abono #3');
    });

    it('reconoce pagos 100% con type `final` como no-anticipo en analíticas', () => {
        expect(
            isDepositOrder({
                id: 'ord-full-final',
                created_at: '2026-12-17T00:00:00.000Z',
                status: 'deposit_paid',
                total_amount: 1650,
                deposit_amount: 825,
                payments: [{ type: 'final', status: 'verified', amount: 1650 }],
            })
        ).toBe(false);

        expect(
            isDepositOrder({
                id: 'ord-split',
                created_at: '2026-12-17T00:00:00.000Z',
                status: 'completed',
                total_amount: 1650,
                deposit_amount: 825,
                payments: [
                    { type: 'deposit', status: 'verified', amount: 825 },
                    { type: 'final', status: 'verified', amount: 825 },
                ],
            })
        ).toBe(true);
    });
});
