'use client';

import { useState } from 'react';
import { updateOrderItemPriceAction } from '@/app/admin/actions';
import Field from '@/components/admin/ui/Field';
import FormSheet from '@/components/admin/ui/FormSheet';
import MoneyInput from '@/components/admin/ui/MoneyInput';
import QuickPicks from '@/components/admin/ui/QuickPicks';
import { useSubmit } from '@/hooks/useSubmit';
import useToastMessage from '@/hooks/useToastMessage';
import { formatLempiras } from '@/lib/accounting/report';
import { getVariantCost } from '@/lib/catalog/variantCost';
import { ITEM_DISCOUNT_AMOUNT, ITEM_DISCOUNTS_PCT } from '@/lib/config/orderAdjustments';
import AdjustmentPreview from './AdjustmentPreview';
import ReasonField from './ReasonField';
import { getItemDisplayName, type OrderDetailItem, type OrderMoney } from './types';

interface EditItemPriceSheetProps {
    orderId: string;
    item: OrderDetailItem;
    money: OrderMoney;
    onClose: () => void;
    onSaved: () => void;
}

const differs = (a: number | null, b: number | null) => (a == null || b == null ? a !== b : Math.abs(a - b) >= 0.01);

function costHint(stored: number | null, catalog: number | null): string {
    if (stored != null) return 'Solo cambia en este pedido.';
    return catalog != null ? `En el catálogo es ${formatLempiras(catalog)}.` : 'Sin costo no se puede calcular la ganancia.';
}

export default function EditItemPriceSheet({ orderId, item, money, onClose, onSaved }: EditItemPriceSheetProps) {
    const toast = useToastMessage();
    const { saving, submit } = useSubmit();
    const quantity = Number(item.quantity) || 1;
    const currentPrice = Number(item.unit_price) || 0;
    const storedCost = item.unit_cost == null ? null : Number(item.unit_cost);
    const catalogCost = getVariantCost(item.product_variants);
    const initialCost = storedCost ?? catalogCost;

    const [price, setPrice] = useState<number | null>(currentPrice);
    const [cost, setCost] = useState<number | null>(initialCost);
    const [reason, setReason] = useState('');

    const costChanged = differs(cost, initialCost);
    const changed = price != null && (differs(price, currentPrice) || costChanged);
    const effectiveCost = cost ?? catalogCost;
    const profit = price != null && effectiveCost != null ? (price - effectiveCost) * quantity : null;

    const pick = (label: string, amount: number, why: string) => ({
        label,
        active: price === amount && amount !== currentPrice,
        onPick: () => {
            setPrice(amount);
            setReason((current) => current || why);
        },
    });

    const save = () =>
        submit(
            () => updateOrderItemPriceAction({ orderId, orderItemId: item.id, unitPrice: price, ...(costChanged ? { unitCost: cost } : {}), reason: reason.trim() || null }),
            () => {
                toast.success('Precio y costo actualizados');
                onSaved();
                onClose();
            },
        );

    return (
        <FormSheet title="Precio y costo" submitLabel="Guardar cambios" saving={saving} disabled={!changed} onSubmit={save} onClose={onClose}>
            <p className="text-sm font-semibold leading-snug text-neutral-200">
                {getItemDisplayName(item)}
                {quantity > 1 && <span className="font-normal text-neutral-400"> · {quantity} unidades</span>}
            </p>
            <Field label="Precio de cada una" className="half">
                {(id) => <MoneyInput id={id} nullable value={price} onChange={setPrice} />}
            </Field>
            <Field label="Costo de cada una" className="half" hint={costHint(storedCost, catalogCost)}>
                {(id) => <MoneyInput id={id} nullable value={cost} placeholder="—" onChange={setCost} />}
            </Field>
            <QuickPicks
                label="Descuentos"
                items={[
                    ...ITEM_DISCOUNTS_PCT.map((pct) => pick(`−${pct}%`, Math.round(currentPrice * (1 - pct / 100)), `Descuento de ${pct}%`)),
                    ...(currentPrice > ITEM_DISCOUNT_AMOUNT
                        ? [pick(`−${formatLempiras(ITEM_DISCOUNT_AMOUNT)}`, currentPrice - ITEM_DISCOUNT_AMOUNT, `Descuento de ${formatLempiras(ITEM_DISCOUNT_AMOUNT)}`)]
                        : []),
                    pick('Regalarla', 0, 'Regalo'),
                ]}
            />
            <ReasonField value={reason} onChange={setReason} />
            <AdjustmentPreview
                money={money}
                change={price == null ? 0 : (price - currentPrice) * quantity}
                extra={profit != null && { label: 'Ganancia', value: <span className={profit < 0 ? 'text-rose-400' : ''}>{formatLempiras(profit)}</span> }}
            />
        </FormSheet>
    );
}
