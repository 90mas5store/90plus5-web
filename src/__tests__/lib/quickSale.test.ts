import { describe, it, expect } from 'vitest';
import {
    computeQuickSaleTotals,
    buildQuickSaleReceipt,
    resolveSaleTimestamp,
} from '@/lib/sales/quickSale';
import { computeMetrics } from '@/components/admin/contabilidad/accountingUtils';
import { quickSaleSchema } from '@/lib/validations';

describe('Venta rápida (entrega inmediata)', () => {
    it('calcula totales, costo del proveedor y ganancia correctamente', () => {
        const totals = computeQuickSaleTotals({
            lines: [
                { label: 'Real Madrid Local · Player · L', quantity: 2, unitPrice: 950, unitCost: 580 },
                { label: 'Short entrenamiento', quantity: 1, unitPrice: 350, unitCost: 200 },
            ],
            discount: 100,
            shipping: 140,
            paid: 2290,
        });

        expect(totals.subtotal).toBe(2250);
        expect(totals.discount).toBe(100);
        expect(totals.shipping).toBe(140);
        expect(totals.total).toBe(2290);
        expect(totals.productCost).toBe(1360);
        expect(totals.remaining).toBe(0);
        expect(totals.profit).toBe(930);
    });

    it('genera recibo limpio para WhatsApp para pago completo y abono parcial', () => {
        const totals = computeQuickSaleTotals({
            lines: [{ label: 'Olimpia Local · Fan · M', quantity: 1, unitPrice: 850, unitCost: 500 }],
            shipping: 0,
            paid: 850,
        });

        const receipt = buildQuickSaleReceipt({
            orderRef: 'A1B2C3D4',
            customerName: 'Carlos Mejía',
            lines: [{ label: 'Olimpia Local · Fan · M', quantity: 1, unitPrice: 850 }],
            totals,
            deliveryLabel: 'Entregado',
        });

        expect(receipt).toContain('Carlos');
        expect(receipt).toContain('#A1B2C3D4');
        expect(receipt).toContain('Olimpia Local · Fan · M');
        expect(receipt).toContain('Pagado al 100%');
        expect(receipt).toContain('Entregado');
    });

    it('fija mediodía UTC-6 para fechas retroactivas y hora actual para hoy', () => {
        const now = new Date('2026-12-17T17:00:00.000Z'); // 11:00 HN
        expect(resolveSaleTimestamp('2026-12-17', now)).toBe(now.toISOString());
        expect(resolveSaleTimestamp('2026-12-10', now)).toBe('2026-12-10T18:00:00.000Z');
    });

    it('prioriza unit_cost congelado sobre product_variants.cost en Contabilidad', () => {
        const metrics = computeMetrics({
            id: '11111111-1111-4111-8111-111111111111',
            created_at: '2026-12-17T18:00:00.000Z',
            status: 'completed',
            sales_channel: 'whatsapp',
            fulfillment_type: 'inmediata',
            total_amount: 950,
            subtotal: 950,
            discount_amount: 0,
            customer_name: 'Ana López',
            order_items: [
                {
                    quantity: 1,
                    unit_price: 950,
                    unit_cost: 600,
                    item_label: 'Camiseta Retro Brasil',
                    product_variants: null,
                    products: null,
                },
            ],
            payments: [{ amount: 950, method: 'Transferencia', notes: 'Banco: BAC', status: 'verified', type: 'final' }],
        });

        expect(metrics.missingCosts).toBe(false);
        expect(metrics.productCost).toBe(600);
        expect(metrics.grossProfit).toBe(350);
        expect(metrics.verifiedPaid).toBe(950);
    });

    it('valida artículos de catálogo y libres en quickSaleSchema', () => {
        const ok = quickSaleSchema.safeParse({
            salesChannel: 'whatsapp',
            deliveryStatus: 'completed',
            saleDate: '2026-12-15',
            customer: { name: 'Luis Pérez', phone: '9988-7766', email: '' },
            shipping: { cost: 0 },
            discountAmount: 0,
            items: [{ item_label: 'Jersey Vintage', quantity: 1, unit_price: 850, unit_cost: 500 }],
            payment: { amount: 850, method: 'Transferencia', bank: 'BAC', reference: '12345' },
            notifyByEmail: true,
        });
        expect(ok.success).toBe(true);

        const badItem = quickSaleSchema.safeParse({
            salesChannel: 'whatsapp',
            deliveryStatus: 'completed',
            saleDate: '2026-12-15',
            customer: { name: 'Luis Pérez' },
            shipping: { cost: 0 },
            discountAmount: 0,
            items: [{ quantity: 1, unit_price: 850 }],
            payment: { amount: 850, method: 'Efectivo' },
        });
        expect(badItem.success).toBe(false);
    });
});
