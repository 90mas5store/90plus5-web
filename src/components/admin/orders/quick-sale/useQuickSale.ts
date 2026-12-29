'use client';

import { useState } from 'react';
import { createQuickSaleAction } from '@/app/admin/quick-sale-actions';
import { bankOf, EMPTY_PAYMENT_SOURCE, type PaymentSource } from '@/components/admin/orders/PaymentFields';
import { useOrderPolicy } from '@/context/OrderPolicyContext';
import { useSubmit } from '@/hooks/useSubmit';
import useToastMessage from '@/hooks/useToastMessage';
import { formatDateKeyInStoreTz } from '@/lib/analytics/timezone';
import { calcDeposit, type OrderPolicy } from '@/lib/config/orderPolicy';
import { DEFAULT_MANUAL_SALES_CHANNEL, QUICK_SALE_DELIVERY_STATUSES, type QuickSaleDeliveryStatus, type SalesChannel } from '@/lib/config/salesChannels';
import { buildQuickSaleReceipt, computeQuickSaleTotals } from '@/lib/sales/quickSale';
import type { QuickSaleDraftItem, QuickSaleSuccessResult } from './types';

export type ManualChannel = Exclude<SalesChannel, 'web'>;

export interface QuickSaleDraft {
    channel: ManualChannel;
    delivery: QuickSaleDeliveryStatus;
    date: string;
    items: QuickSaleDraftItem[];
    name: string;
    phone: string;
    email: string;
    notify: boolean;
    hasShipping: boolean;
    shipping: number;
    municipality: string;
    department: string;
    address: string;
    discount: number;
    payFull: boolean;
    paid: number;
    source: PaymentSource;
    note: string;
}

const emptyDraft = (policy: OrderPolicy): QuickSaleDraft => ({
    channel: DEFAULT_MANUAL_SALES_CHANNEL as ManualChannel,
    delivery: 'completed',
    date: formatDateKeyInStoreTz(new Date()),
    items: [],
    name: '',
    phone: '',
    email: '',
    notify: true,
    hasShipping: false,
    shipping: policy.shippingCost,
    municipality: '',
    department: '',
    address: '',
    discount: 0,
    payFull: true,
    paid: 0,
    source: EMPTY_PAYMENT_SOURCE,
    note: '',
});

function totalsOf({ items, discount, hasShipping, shipping, payFull, paid }: QuickSaleDraft) {
    const base = { lines: items, discount, shipping: hasShipping ? shipping : 0 };
    const full = computeQuickSaleTotals({ ...base, paid: 0 });
    return computeQuickSaleTotals({ ...base, paid: payFull ? full.total : paid });
}

function missingIn({ items, name, date }: QuickSaleDraft, { total, paid }: ReturnType<typeof totalsOf>): string | null {
    if (items.length === 0) return 'Agregá al menos un artículo';
    if (total <= 0) return 'El total tiene que ser mayor que cero';
    if (!name.trim()) return 'Escribí el nombre del cliente';
    if (!date) return 'Elegí la fecha';
    return paid > total + 0.01 ? 'El pago es mayor que el total' : null;
}

/** Los datos de la venta mientras se arma, y su registro. */
export function useQuickSale(onSuccess: () => void) {
    const toast = useToastMessage();
    const policy = useOrderPolicy();
    const { saving, submit } = useSubmit();
    const [draft, setDraft] = useState(() => emptyDraft(policy));
    const [result, setResult] = useState<QuickSaleSuccessResult | null>(null);

    const set = (change: Partial<QuickSaleDraft>) => setDraft((current) => ({ ...current, ...change }));
    const totals = totalsOf(draft);

    const setItem = (uid: string, change: Partial<QuickSaleDraftItem>) =>
        setDraft((current) => ({ ...current, items: current.items.map((item) => (item.uid === uid ? { ...item, ...change } : item)) }));

    const setPayFull = (payFull: boolean) => set({ payFull, paid: payFull ? 0 : calcDeposit(totals.total - totals.shipping, policy) });

    const save = () => {
        const missing = missingIn(draft, totals);
        if (missing) {
            toast.error(missing);
            return;
        }
        const customer = { name: draft.name.trim(), phone: draft.phone.trim() || null, email: draft.email.trim() || null };
        const place = (value: string) => (draft.hasShipping ? value.trim() || null : null);
        void submit(
            () =>
                createQuickSaleAction({
                    salesChannel: draft.channel,
                    deliveryStatus: draft.delivery,
                    saleDate: draft.date,
                    customer,
                    shipping: {
                        cost: totals.shipping,
                        department: place(draft.department),
                        municipality: place(draft.municipality),
                        address: draft.hasShipping ? place(draft.address) : 'Retiro en persona',
                    },
                    discountAmount: totals.discount,
                    items: draft.items.map((item) => ({
                        product_id: item.productId,
                        variant_id: item.variantId,
                        size_id: item.sizeId,
                        item_label: item.productId ? null : item.label,
                        quantity: item.quantity,
                        unit_price: item.unitPrice,
                        unit_cost: item.unitCost,
                    })),
                    payment: { amount: totals.paid, method: draft.source.method, bank: bankOf(draft.source) || null, reference: draft.source.reference.trim() || null },
                    note: draft.note.trim() || null,
                    notifyByEmail: Boolean(customer.email) && draft.notify,
                }),
            ({ orderId, orderRef }) => {
                const deliveryLabel = QUICK_SALE_DELIVERY_STATUSES.find(({ value }) => value === draft.delivery)?.label ?? '';
                setResult({
                    orderId,
                    orderRef,
                    customerName: customer.name,
                    customerPhone: customer.phone,
                    receiptText: buildQuickSaleReceipt({ orderRef, customerName: customer.name, lines: draft.items, totals, deliveryLabel }),
                });
                onSuccess();
            },
        );
    };

    const restart = () => {
        setResult(null);
        setDraft(emptyDraft(policy));
    };

    return { draft, set, setItem, setPayFull, totals, saving, save, result, restart };
}
