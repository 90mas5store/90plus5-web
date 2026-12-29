'use client';

import { useState } from 'react';
import { rejectPaymentAction } from '@/app/admin/actions';
import { CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import FormSheet from '@/components/admin/ui/FormSheet';
import useToastMessage from '@/hooks/useToastMessage';
import { formatLempiras } from '@/lib/accounting/report';
import type { OrderDetailPayment } from './types';

interface RejectPaymentSheetProps {
    payment: OrderDetailPayment;
    onClose: () => void;
    onSaved: () => void;
}

export default function RejectPaymentSheet({ payment, onClose, onSaved }: RejectPaymentSheetProps) {
    const toast = useToastMessage();
    const [reason, setReason] = useState('');
    const [saving, setSaving] = useState(false);

    const reject = async () => {
        setSaving(true);
        try {
            const result = await rejectPaymentAction(payment.id, reason);
            if (!result.success) {
                toast.error(result.error || 'No se pudo rechazar el pago');
                return;
            }
            toast.success('Pago rechazado');
            onSaved();
            onClose();
        } catch {
            toast.error('Se cortó la conexión. Probá de nuevo.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <FormSheet title={`Rechazar pago de ${formatLempiras(Number(payment.amount) || 0)}`} submitLabel="Rechazar pago" saving={saving} onSubmit={reject} onClose={onClose}>
            <Field label="Motivo" hint="Opcional.">
                {(id) => <input id={id} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="El monto no coincide" className={CONTROL} />}
            </Field>
        </FormSheet>
    );
}
