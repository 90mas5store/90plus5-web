'use client';

import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { CARD } from '@/components/admin/surfaces';
import Facts from '@/components/admin/ui/Facts';
import IconButton from '@/components/admin/ui/IconButton';
import { ListEmpty } from '@/components/admin/ui/ListState';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import { formatLempiras } from '@/lib/accounting/report';
import OrderPaymentRow from './OrderPaymentRow';
import PaymentProofSheet from './PaymentProofSheet';
import { describePayments } from './paymentHistory';
import RejectPaymentSheet from './RejectPaymentSheet';
import type { OrderDetailPayment, OrderMoney } from './types';

interface OrderFinancialCardProps {
    money: OrderMoney;
    payments: OrderDetailPayment[];
    cancelled: boolean;
    onVerify: (payment: OrderDetailPayment) => void;
    onEditShipping: () => void;
    onUpdated: () => void;
}

function Balance({ due, credit, settled }: OrderMoney) {
    const [label, amount] = credit > 0.01 ? ['A favor del cliente', credit] : settled ? ['Pagado completo', 0] : ['Falta cobrar', due];
    return (
        <p>
            <span className="block text-sm text-neutral-400">{label}</span>
            <span className={`text-3xl font-black tracking-tight sm:text-4xl ${settled ? 'text-emerald-400' : 'text-white'}`}>{formatLempiras(amount)}</span>
        </p>
    );
}

export default function OrderFinancialCard({ money, payments, cancelled, onVerify, onEditShipping, onUpdated }: OrderFinancialCardProps) {
    const [viewing, setViewing] = useState<OrderDetailPayment | null>(null);
    const [rejecting, setRejecting] = useState<OrderDetailPayment | null>(null);
    const { subtotal, discount, shipping, total, paid } = money;
    const paidPct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
    const waiting = payments.filter(({ status }) => status === 'pending').length;

    return (
        <section className={CARD}>
            <SectionHeader title="Cobro" description={waiting > 0 && (waiting === 1 ? 'Hay 1 pago por revisar.' : `Hay ${waiting} pagos por revisar.`)} />
            <Balance {...money} />
            <div aria-hidden className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                <div className="h-full rounded-full bg-emerald-400" style={{ width: `${paidPct}%` }} />
            </div>
            <div className="mt-3 border-t border-white/[0.06]">
                <Facts
                    items={[
                        { label: 'Camisas', value: formatLempiras(subtotal) },
                        discount > 0 && { label: 'Cupón', value: `− ${formatLempiras(discount)}` },
                        {
                            label: 'Envío',
                            value: shipping > 0 ? formatLempiras(shipping) : 'Gratis',
                            action: !cancelled && <IconButton icon={Pencil} label="Cambiar el envío" onClick={onEditShipping} />,
                        },
                        { label: 'Total', value: formatLempiras(total), strong: true },
                        { label: 'Pagó', value: `${formatLempiras(paid)} · ${paidPct}%` },
                    ]}
                />
            </div>
            <h3 className="mt-2 border-t border-white/[0.06] pt-4 text-sm font-bold text-white">Pagos</h3>
            {payments.length === 0 ? (
                <ListEmpty title="Todavía no hay pagos" />
            ) : (
                <ul className="divide-y divide-white/[0.06]">
                    {describePayments(payments, total, paid).map(({ payment, label }) => (
                        <OrderPaymentRow
                            key={payment.id}
                            payment={payment}
                            label={label}
                            onView={() => setViewing(payment)}
                            onVerify={cancelled ? undefined : () => onVerify(payment)}
                            onReject={cancelled ? undefined : () => setRejecting(payment)}
                        />
                    ))}
                </ul>
            )}
            {viewing && <PaymentProofSheet paymentId={viewing.id} onClose={() => setViewing(null)} />}
            {rejecting && <RejectPaymentSheet payment={rejecting} onClose={() => setRejecting(null)} onSaved={onUpdated} />}
        </section>
    );
}
