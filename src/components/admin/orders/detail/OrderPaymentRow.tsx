import { Check, ImageIcon } from 'lucide-react';
import { ADD_BUTTON, TEXT_BUTTON } from '@/components/admin/ui/styles';
import { formatLempiras } from '@/lib/accounting/report';
import { formatDate } from '@/lib/utils';
import { paymentMethodLabel } from './paymentHistory';
import { VERIFIED_PAYMENT_STATUSES, type OrderDetailPayment } from './types';

interface OrderPaymentRowProps {
    payment: OrderDetailPayment;
    label: string;
    onView: () => void;
    /** Sin acciones cuando el pedido está cancelado. */
    onVerify?: () => void;
    onReject?: () => void;
}

export default function OrderPaymentRow({ payment, label, onView, onVerify, onReject }: OrderPaymentRowProps) {
    const verified = VERIFIED_PAYMENT_STATUSES.includes(payment.status);
    const rejected = payment.status === 'rejected' || payment.status === 'failed';
    const waiting = payment.status === 'pending';
    const notes = (payment.notes ?? '').split('|').map((note) => note.trim());
    return (
        <li className={`py-3 ${rejected ? 'opacity-60' : ''}`}>
            <div className="flex items-baseline justify-between gap-3 text-sm font-bold text-white">
                <span className="min-w-0">
                    {label} <span className={`text-xs font-semibold ${verified ? 'text-emerald-400' : rejected ? 'text-neutral-400' : 'text-amber-300'}`}>· {verified ? 'Verificado' : rejected ? 'Rechazado' : 'Por revisar'}</span>
                </span>
                <span className={`shrink-0 ${rejected ? 'line-through' : ''}`}>{formatLempiras(Number(payment.amount) || 0)}</span>
            </div>
            <p className="mt-0.5 break-words text-xs leading-relaxed text-neutral-400" suppressHydrationWarning>
                {[paymentMethodLabel(payment.method), formatDate(payment.created_at, false), ...notes].filter(Boolean).join(' · ')}
            </p>
            {(payment.proof_url || (waiting && onVerify)) && (
                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
                    {waiting && onVerify && (
                        <button type="button" onClick={onVerify} className={ADD_BUTTON}>
                            <Check aria-hidden className="h-4 w-4" />
                            Verificar
                        </button>
                    )}
                    {payment.proof_url && (
                        <button type="button" onClick={onView} className={TEXT_BUTTON}>
                            <ImageIcon aria-hidden className="h-4 w-4" />
                            Comprobante
                        </button>
                    )}
                    {waiting && onReject && (
                        <button type="button" onClick={onReject} className={`${TEXT_BUTTON} hover:text-rose-400`}>
                            Rechazar
                        </button>
                    )}
                </div>
            )}
        </li>
    );
}
