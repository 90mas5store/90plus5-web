'use client';

import { useState } from 'react';
import { updateOrderShippingCostAction } from '@/app/admin/actions';
import Field from '@/components/admin/ui/Field';
import FormSheet from '@/components/admin/ui/FormSheet';
import MoneyInput from '@/components/admin/ui/MoneyInput';
import QuickPicks from '@/components/admin/ui/QuickPicks';
import { useOrderPolicy } from '@/context/OrderPolicyContext';
import { useSubmit } from '@/hooks/useSubmit';
import useToastMessage from '@/hooks/useToastMessage';
import { formatLempiras } from '@/lib/accounting/report';
import { SHIPPING_PRESETS } from '@/lib/config/orderAdjustments';
import AdjustmentPreview from './AdjustmentPreview';
import ReasonField from './ReasonField';
import type { OrderMoney } from './types';

interface EditShippingSheetProps {
    orderId: string;
    money: OrderMoney;
    onClose: () => void;
    onSaved: () => void;
}

export default function EditShippingSheet({ orderId, money, onClose, onSaved }: EditShippingSheetProps) {
    const toast = useToastMessage();
    const { shippingCost: standard } = useOrderPolicy();
    const { saving, submit } = useSubmit();
    const [cost, setCost] = useState<number | null>(money.shipping);
    const [reason, setReason] = useState('');
    const change = cost == null ? 0 : cost - money.shipping;
    const presets = Array.from(new Set([0, standard, ...SHIPPING_PRESETS])).sort((a, b) => a - b);

    const save = () =>
        submit(
            () => updateOrderShippingCostAction({ orderId, shippingCost: cost, reason: reason.trim() || null }),
            () => {
                toast.success('Envío actualizado');
                onSaved();
                onClose();
            },
        );

    return (
        <FormSheet title="Cambiar el envío" submitLabel="Guardar envío" saving={saving} disabled={Math.abs(change) < 0.01} onSubmit={save} onClose={onClose}>
            <Field label="Cuánto paga el cliente">{(id) => <MoneyInput id={id} nullable value={cost} onChange={setCost} />}</Field>
            <QuickPicks
                label="Tarifas"
                items={presets.map((preset) => ({ label: preset === 0 ? 'Gratis' : formatLempiras(preset), active: cost === preset, onPick: () => setCost(preset) }))}
            />
            <ReasonField value={reason} onChange={setReason} />
            <AdjustmentPreview money={money} change={change} />
        </FormSheet>
    );
}
