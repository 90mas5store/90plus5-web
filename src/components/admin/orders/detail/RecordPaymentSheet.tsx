'use client';

import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { recordOrderPaymentAction } from '@/app/admin/actions';
import PaymentFields, { bankOf, isCash } from '@/components/admin/orders/PaymentFields';
import { CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import FormSheet from '@/components/admin/ui/FormSheet';
import MoneyInput from '@/components/admin/ui/MoneyInput';
import QuickPicks from '@/components/admin/ui/QuickPicks';
import { HINT, TEXT_BUTTON } from '@/components/admin/ui/styles';
import Switch from '@/components/admin/ui/Switch';
import { useOrderPolicy } from '@/context/OrderPolicyContext';
import { useSubmit } from '@/hooks/useSubmit';
import useToastMessage from '@/hooks/useToastMessage';
import { formatLempiras } from '@/lib/accounting/report';
import { formatDateKeyInStoreTz } from '@/lib/analytics/timezone';
import { calcDeposit } from '@/lib/config/orderPolicy';
import { getStatusLabel } from '@/lib/config/orderStatus';
import { getPaymentProofViewUrl } from '@/lib/payments/paymentProof';
import { suggestAmount, suggestSource, suggestStatus } from './paymentSuggestion';
import { normalizeOrderStatus, type OrderDetailData, type OrderDetailPayment, type OrderMoney } from './types';

interface RecordPaymentSheetProps {
    order: OrderDetailData;
    money: OrderMoney;
    /** La etapa que no puede empezar sin este pago. */
    target: string | null;
    /** El pago que subió el cliente y hay que revisar. */
    payment: OrderDetailPayment | null;
    onClose: () => void;
    onSaved: () => void;
}

export default function RecordPaymentSheet({ order, money, target, payment, onClose, onSaved }: RecordPaymentSheetProps) {
    const toast = useToastMessage();
    const policy = useOrderPolicy();
    const { saving, submit } = useSubmit();
    const deposit = order.deposit_amount || calcDeposit(money.total, policy);
    const nextStatus = suggestStatus(order.status, target);

    const [amount, setAmount] = useState(() => suggestAmount({ status: order.status, target, payment, money, deposit }));
    const [source, setSource] = useState(() => suggestSource(payment));
    const [date, setDate] = useState(() => formatDateKeyInStoreTz(new Date()));
    const [note, setNote] = useState('');
    // En las demás etapas, un pago no mueve el pedido si nadie lo pide
    const [advance, setAdvance] = useState(Boolean(target) || normalizeOrderStatus(order.status) === 'pending_payment_50');

    const left = Math.max(0, Math.round((money.due - amount) * 100) / 100);
    const reference = source.reference.trim() || (isCash(source) ? `EFECTIVO-${date}` : '');
    const missing = !(amount > 0) ? 'Escribí cuánto pagó' : !bankOf(source) ? 'Elegí el banco' : !reference ? 'Escribí el número de comprobante' : !date ? 'Elegí la fecha' : null;

    const save = () => {
        if (missing) {
            toast.error(missing);
            return;
        }
        const targetStatus = advance ? nextStatus : null;
        void submit(
            () =>
                recordOrderPaymentAction(order.id, {
                    amount,
                    method: source.method,
                    bank: bankOf(source),
                    reference,
                    date,
                    note: note.trim() || null,
                    paymentIdToVerify: payment?.id ?? null,
                    targetStatus,
                }),
            () => {
                toast.success(targetStatus ? `Pago guardado. El pedido pasó a «${getStatusLabel(targetStatus)}»` : 'Pago guardado');
                onSaved();
                onClose();
            },
        );
    };

    return (
        <FormSheet title={payment ? 'Revisar pago' : 'Registrar pago'} submitLabel={payment ? 'Verificar pago' : 'Guardar pago'} saving={saving} onSubmit={save} onClose={onClose}>
            {payment?.proof_url && (
                <a href={getPaymentProofViewUrl(payment.id)} target="_blank" rel="noopener noreferrer" className={TEXT_BUTTON}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- archivo privado que se sirve por una ruta del panel */}
                    <img src={getPaymentProofViewUrl(payment.id)} alt="" className="h-16 w-12 rounded-lg bg-white/[0.04] object-cover" />
                    Ver el comprobante
                    <ExternalLink aria-hidden className="h-4 w-4" />
                </a>
            )}
            <Field
                label="Cuánto pagó"
                hint={amount > 0 && (left > 0.01 ? `Después de este pago faltan ${formatLempiras(left)}.` : 'Con este pago queda pagado completo.')}
            >
                {(id) => <MoneyInput id={id} value={amount} onChange={setAmount} />}
            </Field>
            {money.due > 0.01 && (
                <QuickPicks
                    label="Montos"
                    items={[
                        ...(money.due > deposit + 1 ? [{ label: `Anticipo · ${formatLempiras(deposit)}`, active: amount === deposit, onPick: () => setAmount(deposit) }] : []),
                        { label: `Todo · ${formatLempiras(money.due)}`, active: amount === money.due, onPick: () => setAmount(money.due) },
                    ]}
                />
            )}
            <PaymentFields value={source} onChange={setSource} />
            <Field label="Fecha del pago">{(id) => <input id={id} type="date" value={date} onChange={(event) => setDate(event.target.value)} className={CONTROL} />}</Field>
            <Field label="Nota" hint="Opcional. Solo la ve el equipo.">
                {(id) => <input id={id} value={note} maxLength={200} onChange={(event) => setNote(event.target.value)} className={CONTROL} />}
            </Field>
            {nextStatus && !target && <Switch label={`Pasar el pedido a «${getStatusLabel(nextStatus)}»`} checked={advance} onChange={setAdvance} />}
            <p className={HINT}>
                {nextStatus && target && `Al guardar, el pedido pasa a «${getStatusLabel(nextStatus)}». `}
                El cliente recibe un correo con este pago y lo que le falta.
            </p>
        </FormSheet>
    );
}
