'use client';

import { useState } from 'react';
import {
    Plus,
    ChevronDown,
    ImageIcon,
    X,
    ExternalLink,
    Check,
    Loader2,
    Pencil,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { motion, AnimatePresence, useReducedMotion } from '@/lib/motion';
import Portal from '@/components/ui/Portal';
import { rejectPaymentAction } from '@/app/admin/actions';
import { formatPaymentInstallmentLabel } from '@/lib/payments/paymentType';
import { getPaymentProofViewUrl } from '@/lib/payments/paymentProof';
import { OrderDetailPayment, VERIFIED_PAYMENT_STATUSES, isCancelledOrder } from './types';

export interface OrderFinancialCardProps {
    orderStatus: string;
    subtotal: number;
    discountAmount: number;
    shippingCost: number;
    totalAmount: number;
    verifiedPaidSum: number;
    remainingBalance: number;
    overpaidAmount: number;
    payments: OrderDetailPayment[];
    onOpenNewPayment: () => void;
    onOpenVerifyPayment: (payment: OrderDetailPayment) => void;
    onEditShipping: () => void;
    onPaymentUpdated: () => void;
}

export default function OrderFinancialCard({
    orderStatus,
    subtotal,
    discountAmount,
    shippingCost,
    totalAmount,
    verifiedPaidSum,
    remainingBalance,
    overpaidAmount,
    payments,
    onOpenNewPayment,
    onOpenVerifyPayment,
    onEditShipping,
    onPaymentUpdated,
}: OrderFinancialCardProps) {
    const prefersReducedMotion = useReducedMotion();
    const [breakdownOpen, setBreakdownOpen] = useState(false);
    const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
    const [rejectingId, setRejectingId] = useState<string | null>(null);
    const [rejectReason, setRejectReason] = useState('');
    const [submittingReject, setSubmittingReject] = useState(false);

    const cancelled = isCancelledOrder(orderStatus);
    const isFullyPaid = remainingBalance <= 0.01 && totalAmount > 0;
    const paidPct = totalAmount > 0 ? Math.min(100, Math.round((verifiedPaidSum / totalAmount) * 100)) : 0;

    const sortedPayments = [...payments].sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );

    const verifiedCount = sortedPayments.filter((p) => VERIFIED_PAYMENT_STATUSES.includes(p.status)).length;
    const pendingCount = sortedPayments.filter((p) => p.status === 'pending').length;

    const handleConfirmReject = async (paymentId: string) => {
        setSubmittingReject(true);
        try {
            const res = await rejectPaymentAction(paymentId, rejectReason);
            if (!res.success) {
                toast.error(res.error || 'No se pudo rechazar el pago');
                return;
            }
            toast.success('Comprobante marcado como rechazado');
            setRejectingId(null);
            setRejectReason('');
            onPaymentUpdated();
        } catch (err) {
            console.error(err);
            toast.error('Error al rechazar el pago');
        } finally {
            setSubmittingReject(false);
        }
    };

    let runningVerifiedIndex = 0;
    let runningVerifiedSum = 0;

    return (
        <section className="bg-[#0a0c10]/80 backdrop-blur-xl border border-white/[0.08] rounded-2xl sm:rounded-3xl p-5 sm:p-6 relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent space-y-5">
            {/* Subheader limpio: acción secundaria calmada (no compite con el CTA del header) */}
            <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-white/[0.06]">
                <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-extrabold text-white tracking-tight">
                        Centro Financiero
                    </h2>
                    <p className="text-[11px] text-neutral-400 mt-0.5">
                        {verifiedCount} {verifiedCount === 1 ? 'pago' : 'pagos'}
                        {pendingCount > 0 && (
                            <span className="text-amber-300 font-semibold"> · {pendingCount} por revisar</span>
                        )}
                    </p>
                </div>

                {!cancelled && (
                    <button
                        type="button"
                        onClick={onOpenNewPayment}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] active:scale-[0.98] text-white text-xs font-bold transition-all shrink-0"
                    >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Abono</span>
                    </button>
                )}
            </div>

            {/* Cifras financieras limpias en un solo bloque tipográfico (sin cajas KPI anidadas) */}
            <div className="space-y-3">
                <div className="grid grid-cols-2 gap-4 divide-x divide-white/[0.06]">
                    <div>
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                            Cobrado ({paidPct}%)
                        </span>
                        <p className="text-2xl sm:text-3xl font-black font-mono text-emerald-400 tracking-tight mt-1">
                            L {verifiedPaidSum.toLocaleString('es-HN')}
                        </p>
                    </div>

                    <div className="pl-4">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                            {overpaidAmount > 0.01 ? 'Saldo a favor' : 'Pendiente'}
                        </span>
                        {overpaidAmount > 0.01 ? (
                            <p className="text-2xl sm:text-3xl font-black font-mono text-sky-400 tracking-tight mt-1">
                                L {overpaidAmount.toLocaleString('es-HN')}
                            </p>
                        ) : isFullyPaid ? (
                            <p className="text-2xl sm:text-3xl font-black font-mono text-white/40 tracking-tight mt-1">
                                L 0
                            </p>
                        ) : (
                            <p className="text-2xl sm:text-3xl font-black font-mono text-amber-400 tracking-tight mt-1">
                                L {remainingBalance.toLocaleString('es-HN')}
                            </p>
                        )}
                    </div>
                </div>

                {/* Barra de progreso limpia */}
                <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                        style={{ width: `${paidPct}%` }}
                        className={`h-full rounded-full transition-all duration-500 ${
                            isFullyPaid ? 'bg-emerald-400' : 'bg-gradient-to-r from-primary to-amber-400'
                        }`}
                    />
                </div>
            </div>

            {/* Desglose directo en flujo (sin caja interior) */}
            <div className="pt-3 border-t border-white/[0.06]">
                <button
                    type="button"
                    onClick={() => setBreakdownOpen((v) => !v)}
                    className="w-full flex items-center justify-between py-1 text-xs text-neutral-400 hover:text-white transition-colors"
                >
                    <span>
                        Desglose · Total{' '}
                        <strong className="text-white font-mono">L {totalAmount.toLocaleString('es-HN')}</strong>
                    </span>
                    <ChevronDown
                        className={`w-4 h-4 transition-transform ${breakdownOpen ? 'rotate-180' : ''}`}
                    />
                </button>

                {breakdownOpen && (
                    <div className="pt-3 space-y-2 text-xs">
                        <div className="flex justify-between text-neutral-400">
                            <span>Subtotal camisas</span>
                            <span className="font-mono text-neutral-200">L {subtotal.toLocaleString('es-HN')}</span>
                        </div>
                        {discountAmount > 0 && (
                            <div className="flex justify-between text-emerald-400">
                                <span>Descuento cupón</span>
                                <span className="font-mono">- L {discountAmount.toLocaleString('es-HN')}</span>
                            </div>
                        )}
                        <div className="flex items-center justify-between text-neutral-400 gap-2">
                            <span>Envío</span>
                            <div className="flex items-center gap-2">
                                <span className="font-mono text-neutral-200">
                                    {shippingCost > 0 ? `L ${shippingCost.toLocaleString('es-HN')}` : 'Gratis'}
                                </span>
                                {!cancelled && (
                                    <button
                                        type="button"
                                        onClick={onEditShipping}
                                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-400 hover:text-white transition-colors"
                                    >
                                        <Pencil className="w-3 h-3" />
                                        Editar
                                    </button>
                                )}
                            </div>
                        </div>
                        <div className="flex justify-between pt-2 border-t border-white/[0.06] text-white font-extrabold text-sm">
                            <span>Total neto</span>
                            <span className="font-mono">L {totalAmount.toLocaleString('es-HN')}</span>
                        </div>
                    </div>
                )}
            </div>

            {/* Movimientos de pagos con divisores limpios (cero cajas ni píldoras anidadas) */}
            <div className="pt-3 border-t border-white/[0.06] space-y-2">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                    Movimientos
                </span>

                {sortedPayments.length === 0 ? (
                    <div className="py-5 text-center space-y-2">
                        <p className="text-xs text-neutral-500">Aún no hay abonos registrados.</p>
                        {!cancelled && (
                            <button
                                type="button"
                                onClick={onOpenNewPayment}
                                className="inline-flex items-center gap-1 text-xs font-bold text-white hover:text-primary transition-colors"
                            >
                                <Plus className="w-3.5 h-3.5" />
                                Registrar primer pago
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="divide-y divide-white/[0.06]">
                        {sortedPayments.map((payment) => {
                            const isVerified = VERIFIED_PAYMENT_STATUSES.includes(payment.status);
                            const isPending = payment.status === 'pending';
                            const isRejected = payment.status === 'rejected' || payment.status === 'failed';

                            if (isVerified) {
                                runningVerifiedIndex += 1;
                                runningVerifiedSum = Math.round((runningVerifiedSum + (Number(payment.amount) || 0)) * 100) / 100;
                            }

                            const label = formatPaymentInstallmentLabel({
                                type: payment.type,
                                status: payment.status,
                                amount: Number(payment.amount) || 0,
                                totalAmount,
                                verifiedIndex: runningVerifiedIndex,
                                verifiedCount,
                                cumulativeVerifiedAfter: runningVerifiedSum,
                                verifiedPaidSum,
                                isVerified,
                            });
                            const methodLabel =
                                payment.method === 'paypal'
                                    ? 'PayPal'
                                    : payment.method === 'tarjeta'
                                        ? 'Tarjeta'
                                        : payment.method || 'Transferencia';
                            const detailsLine = [
                                methodLabel,
                                new Date(payment.created_at).toLocaleDateString('es-HN'),
                                ...(payment.notes
                                    ? payment.notes.split('|').map((n) => n.trim()).filter(Boolean)
                                    : []),
                            ].join(' · ');

                            return (
                                <div
                                    key={payment.id}
                                    className={`py-3.5 first:pt-2 last:pb-0 space-y-2 ${isRejected ? 'opacity-55' : ''}`}
                                >
                                    <div className="flex items-baseline justify-between gap-3">
                                        <div className="min-w-0 flex items-center gap-2 flex-wrap">
                                            <span className="text-xs sm:text-sm font-bold text-white">
                                                {label}
                                            </span>
                                            <span
                                                className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                                                    isVerified
                                                        ? 'text-emerald-400'
                                                        : isRejected
                                                            ? 'text-rose-400'
                                                            : 'text-amber-300'
                                                }`}
                                            >
                                                <span
                                                    className={`w-1.5 h-1.5 rounded-full ${
                                                        isVerified
                                                            ? 'bg-emerald-400'
                                                            : isRejected
                                                                ? 'bg-rose-400'
                                                                : 'bg-amber-400'
                                                    }`}
                                                />
                                                {isVerified ? 'Verificado' : isRejected ? 'Rechazado' : 'Por revisar'}
                                            </span>
                                        </div>

                                        <span
                                            className={`text-sm sm:text-base font-black font-mono shrink-0 ${
                                                isRejected ? 'text-rose-400 line-through' : 'text-white'
                                            }`}
                                        >
                                            L {Number(payment.amount || 0).toLocaleString('es-HN')}
                                        </span>
                                    </div>

                                    {/* Metadata consolidada en una sola línea limpia */}
                                    <p className="text-[11px] text-neutral-400 leading-relaxed break-words">
                                        {detailsLine}
                                    </p>

                                    {/* Comprobante inline discreto */}
                                    {payment.proof_url && (
                                        <button
                                            type="button"
                                            onClick={() => setLightboxUrl(getPaymentProofViewUrl(payment.id))}
                                            className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-300 hover:text-white transition-colors pt-0.5"
                                        >
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img
                                                src={getPaymentProofViewUrl(payment.id)}
                                                alt="Comprobante"
                                                className="w-7 h-7 rounded-md object-cover bg-black border border-white/10"
                                            />
                                            <ImageIcon className="w-3.5 h-3.5 text-primary" />
                                            <span className="underline decoration-white/20 underline-offset-4">
                                                Ver comprobante
                                            </span>
                                        </button>
                                    )}

                                    {/* Acciones en pago pendiente: Verificar (principal local) vs Rechazar (secundario ghost) */}
                                    {isPending && !cancelled && (
                                        <div className="pt-1.5">
                                            {rejectingId === payment.id ? (
                                                <div className="space-y-2 pt-1">
                                                    <input
                                                        type="text"
                                                        placeholder="Motivo del rechazo (opcional)..."
                                                        value={rejectReason}
                                                        onChange={(e) => setRejectReason(e.target.value)}
                                                        className="w-full bg-black/50 border border-rose-500/30 rounded-xl px-3 py-2 text-xs text-white placeholder:text-neutral-500 outline-none focus:border-rose-400"
                                                    />
                                                    <div className="flex items-center gap-3">
                                                        <button
                                                            type="button"
                                                            disabled={submittingReject}
                                                            onClick={() => handleConfirmReject(payment.id)}
                                                            className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5"
                                                        >
                                                            {submittingReject && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                                            Confirmar rechazo
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={submittingReject}
                                                            onClick={() => {
                                                                setRejectingId(null);
                                                                setRejectReason('');
                                                            }}
                                                            className="text-xs font-semibold text-neutral-400 hover:text-white py-2"
                                                        >
                                                            Cancelar
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-3">
                                                    <button
                                                        type="button"
                                                        onClick={() => onOpenVerifyPayment(payment)}
                                                        className="bg-emerald-500/15 hover:bg-emerald-500/25 active:scale-[0.98] text-emerald-300 border border-emerald-500/25 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all inline-flex items-center gap-1.5"
                                                    >
                                                        <Check className="w-3.5 h-3.5" />
                                                        Verificar pago
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setRejectingId(payment.id)}
                                                        className="text-xs font-semibold text-neutral-500 hover:text-rose-400 transition-colors py-1.5"
                                                    >
                                                        Rechazar
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Lightbox de Comprobante (vía Portal para evitar recorte por backdrop-blur/overflow-hidden) */}
            <Portal>
                <AnimatePresence>
                    {lightboxUrl && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.18 }}
                            className="fixed inset-0 z-[80] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
                            onClick={() => setLightboxUrl(null)}
                        >
                            <motion.div
                                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
                                animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
                                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                                transition={
                                    prefersReducedMotion
                                        ? { duration: 0.15 }
                                        : { type: 'spring', bounce: 0, duration: 0.3 }
                                }
                                onClick={(e) => e.stopPropagation()}
                                className="relative max-w-2xl w-full bg-[#0a0c10] border border-white/15 rounded-3xl overflow-hidden shadow-2xl"
                            >
                                <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.08]">
                                    <span className="text-xs font-bold uppercase tracking-wider text-neutral-300">
                                        Comprobante de pago
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <a
                                            href={lightboxUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-300 hover:text-white px-2.5 py-1.5"
                                        >
                                            <ExternalLink className="w-3.5 h-3.5" />
                                            Abrir original
                                        </a>
                                        <button
                                            type="button"
                                            onClick={() => setLightboxUrl(null)}
                                            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10"
                                            aria-label="Cerrar visor"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                                <div className="p-3 bg-black/60 flex items-center justify-center max-h-[75dvh]">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={lightboxUrl}
                                        alt="Comprobante de pago"
                                        className="max-h-[70dvh] w-auto object-contain rounded-xl"
                                    />
                                </div>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </Portal>
        </section>
    );
}
