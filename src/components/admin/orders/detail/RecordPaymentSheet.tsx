'use client';

import { useState, useEffect } from 'react';
import {
    X,
    CheckCircle2,
    Loader2,
    Mail,
    ArrowRight,
    Landmark,
    Receipt,
    ExternalLink,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { motion, AnimatePresence, useReducedMotion } from '@/lib/motion';
import Portal from '@/components/ui/Portal';
import { recordOrderPaymentAction } from '@/app/admin/actions';
import { getPaymentProofViewUrl } from '@/lib/payments/paymentProof';
import { getStatusLabel } from '@/components/admin/OrderStatusBadge';
import { QUICK_PAYMENT_METHODS as QUICK_METHODS, QUICK_BANKS } from '@/lib/config/paymentQuickPicks';
import { OrderDetailPayment, normalizeOrderStatus } from './types';
import { useOrderPolicy } from '@/context/OrderPolicyContext';
import { calcDeposit } from '@/lib/config/orderPolicy';

export interface RecordPaymentSheetProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    orderId: string;
    currentStatus: string;
    totalAmount: number;
    /** Anticipo acordado en este pedido. */
    depositAmount?: number;
    verifiedPaidSum: number;
    forcedTargetStatus?: string | null;
    paymentToVerify?: OrderDetailPayment | null;
}

export default function RecordPaymentSheet({
    isOpen,
    onClose,
    onSuccess,
    orderId,
    currentStatus,
    totalAmount,
    depositAmount,
    verifiedPaidSum,
    forcedTargetStatus = null,
    paymentToVerify = null,
}: RecordPaymentSheetProps) {
    const policy = useOrderPolicy();
    const prefersReducedMotion = useReducedMotion();
    const [loading, setLoading] = useState(false);

    const normalizedStatus = normalizeOrderStatus(currentStatus);
    const remainingBalance = Math.max(0, Math.round((totalAmount - verifiedPaidSum) * 100) / 100);
    const depositDue = depositAmount || calcDeposit(totalAmount, policy);

    const [method, setMethod] = useState<string>('Transferencia');
    const [bank, setBank] = useState<string>('');
    const [date, setDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
    const [reference, setReference] = useState<string>('');
    const [amount, setAmount] = useState<string>('');
    const [note, setNote] = useState<string>('');
    const [advanceStatus, setAdvanceStatus] = useState<boolean>(false);

    // Determinar si hay una sugerencia inteligente de avance de estado
    const suggestedStatus: string | null = (() => {
        if (forcedTargetStatus && forcedTargetStatus !== currentStatus) return forcedTargetStatus;
        if (normalizedStatus === 'pending_payment_50') return 'deposit_paid';
        if (normalizedStatus === 'pending_second_payment') return 'shipped_to_costumer';
        return null;
    })();

    useEffect(() => {
        if (!isOpen) return;

        const today = new Date().toISOString().split('T')[0];
        setDate(today);
        setReference('');
        setNote('');

        // Método sugerido
        if (paymentToVerify?.method) {
            const m = paymentToVerify.method.toLowerCase();
            if (m.includes('efectivo')) setMethod('Efectivo');
            else if (m.includes('tarjeta')) setMethod('Tarjeta');
            else setMethod('Transferencia');
        } else {
            setMethod('Transferencia');
        }

        // Banco sugerido si venía en notas
        const bankMatch = paymentToVerify?.notes?.match(/Banco:\s*([^|]+)/i);
        setBank(bankMatch ? bankMatch[1].trim() : '');

        // Monto sugerido
        if (paymentToVerify && paymentToVerify.amount > 0) {
            setAmount(Number(paymentToVerify.amount).toFixed(2));
        } else if (forcedTargetStatus === 'deposit_paid' || normalizedStatus === 'pending_payment_50') {
            const suggested = remainingBalance > 0 ? Math.min(depositDue, remainingBalance) : depositDue;
            setAmount(suggested > 0 ? suggested.toFixed(2) : '');
        } else if (remainingBalance > 0) {
            setAmount(remainingBalance.toFixed(2));
        } else {
            setAmount('');
        }

        // Toggle inteligente de avance de estado
        if (forcedTargetStatus) {
            setAdvanceStatus(true);
        } else if (normalizedStatus === 'pending_payment_50') {
            setAdvanceStatus(true);
        } else {
            // En tránsito, en proveedor, listo para entrega, pendiente 2do pago:
            // por defecto NO altera la logística para evitar saltos accidentales
            setAdvanceStatus(false);
        }
    }, [isOpen, paymentToVerify, forcedTargetStatus, normalizedStatus, depositDue, remainingBalance]);

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !loading) onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, loading, onClose]);

    const parsedAmount = parseFloat(amount) || 0;
    const projectedPaid = Math.round((verifiedPaidSum + parsedAmount) * 100) / 100;
    const projectedRemaining = Math.max(0, Math.round((totalAmount - projectedPaid) * 100) / 100);
    const willLiquidate = parsedAmount > 0 && projectedRemaining <= 0.01;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (parsedAmount <= 0) {
            toast.error('Ingresa un monto mayor a 0');
            return;
        }

        const effectiveBank = bank.trim() || (method === 'Efectivo' ? 'Efectivo en caja' : '');
        if (!effectiveBank) {
            toast.error('Indica el banco o billetera');
            return;
        }

        const effectiveRef = reference.trim() || (method === 'Efectivo' ? `EFECTIVO-${date}` : '');
        if (!effectiveRef) {
            toast.error('Ingresa el número de referencia o recibo');
            return;
        }

        setLoading(true);
        try {
            const targetStatus = suggestedStatus && advanceStatus ? suggestedStatus : null;
            const res = await recordOrderPaymentAction(orderId, {
                amount: parsedAmount,
                method,
                bank: effectiveBank,
                reference: effectiveRef,
                date,
                note: note.trim() || null,
                paymentIdToVerify: paymentToVerify?.id ?? null,
                targetStatus,
            });

            if (!res.success) {
                toast.error(res.error || 'No se pudo registrar el pago');
                return;
            }

            toast.success(
                targetStatus
                    ? `Pago registrado · Estado actualizado a ${getStatusLabel(targetStatus)}`
                    : willLiquidate
                        ? 'Pago registrado · Pedido 100% saldado y cliente notificado'
                        : 'Abono registrado y cliente notificado por correo'
            );
            onSuccess();
            onClose();
        } catch (err) {
            console.error(err);
            toast.error('Error inesperado al registrar el pago');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Portal>
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center sm:p-4 bg-black/75 backdrop-blur-md"
                    onClick={() => !loading && onClose()}
                >
                    <motion.div
                        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 36, scale: 0.98 }}
                        animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
                        exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 28, scale: 0.98 }}
                        transition={
                            prefersReducedMotion
                                ? { duration: 0.18 }
                                : { type: 'spring', bounce: 0, duration: 0.35 }
                        }
                        onClick={(e) => e.stopPropagation()}
                        className="w-full sm:max-w-lg bg-[#0a0c10] border-t sm:border border-white/[0.12] rounded-t-3xl sm:rounded-3xl shadow-2xl relative overflow-hidden max-h-[92dvh] flex flex-col before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/25 before:to-transparent"
                    >
                        {/* Grab handle móvil */}
                        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
                            <span className="w-10 h-1 rounded-full bg-white/20" />
                        </div>

                        {/* Header */}
                        <div className="flex items-start justify-between gap-3 px-5 pt-3 sm:pt-5 pb-4 border-b border-white/[0.06] shrink-0">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="p-2 rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
                                    <Receipt className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                    <h2 className="text-base sm:text-lg font-black text-white tracking-tight truncate">
                                        {paymentToVerify ? 'Verificar comprobante de pago' : 'Registrar pago o abono'}
                                    </h2>
                                    <p className="text-xs text-neutral-400">
                                        {remainingBalance > 0.01
                                            ? `Saldo actual pendiente: L ${remainingBalance.toLocaleString('es-HN')}`
                                            : 'Pedido actualmente saldado — abono adicional'}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                disabled={loading}
                                onClick={onClose}
                                className="p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-white/10 active:scale-95 transition-all shrink-0"
                                aria-label="Cerrar"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Body scrollable */}
                        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-4">
                            {/* Vista previa de comprobante si estamos verificando uno */}
                            {paymentToVerify?.proof_url && (
                                <a
                                    href={getPaymentProofViewUrl(paymentToVerify.id)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-3 p-2.5 rounded-2xl bg-white/[0.03] border border-white/[0.08] hover:border-white/20 transition-colors"
                                >
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={getPaymentProofViewUrl(paymentToVerify.id)}
                                        alt="Comprobante"
                                        className="w-12 h-12 rounded-xl object-cover bg-black border border-white/10 shrink-0"
                                    />
                                    <div className="flex-1 min-w-0">
                                        <p className="text-xs font-bold text-white">Comprobante adjunto por el cliente</p>
                                        <p className="text-[11px] text-neutral-400 truncate">Toca para abrir en pantalla completa</p>
                                    </div>
                                    <ExternalLink className="w-4 h-4 text-neutral-400 shrink-0" />
                                </a>
                            )}

                            {/* Monto + chips rápidos */}
                            <div>
                                <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                                    <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                                        Monto recibido (L)
                                    </label>
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        {depositDue > 0 && remainingBalance > depositDue + 1 && (
                                            <button
                                                type="button"
                                                onClick={() => setAmount(depositDue.toFixed(2))}
                                                className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-neutral-200 border border-white/[0.08] active:scale-95 transition-all"
                                            >
                                                Anticipo · L {depositDue.toLocaleString('es-HN')}
                                            </button>
                                        )}
                                        {remainingBalance > 0.01 && (
                                            <button
                                                type="button"
                                                onClick={() => setAmount(remainingBalance.toFixed(2))}
                                                className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 active:scale-95 transition-all"
                                            >
                                                Saldar · L {remainingBalance.toLocaleString('es-HN')}
                                            </button>
                                        )}
                                    </div>
                                </div>
                                <div className="relative">
                                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 font-mono font-bold text-base">
                                        L
                                    </span>
                                    <input
                                        required
                                        type="number"
                                        inputMode="decimal"
                                        step="0.01"
                                        min="0.01"
                                        placeholder="0.00"
                                        value={amount}
                                        onChange={(e) => setAmount(e.target.value)}
                                        className="w-full bg-black/50 border border-white/[0.1] rounded-xl pl-9 pr-4 py-3 text-xl font-black font-mono text-white placeholder:text-neutral-600 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all"
                                    />
                                </div>

                                {/* Proyección en vivo del saldo */}
                                {parsedAmount > 0 && (
                                    <div className="mt-2 flex items-center justify-between text-[11px] px-3 py-2 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                                        <span className="text-neutral-400">Nuevo saldo tras este abono:</span>
                                        {willLiquidate ? (
                                            <span className="font-bold text-emerald-400">✓ L 0 (100% Saldado)</span>
                                        ) : (
                                            <span className="font-mono font-bold text-amber-400">
                                                L {projectedRemaining.toLocaleString('es-HN')} pendientes
                                            </span>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Método de pago (Control Segmentado) */}
                            <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                                    Método de pago
                                </label>
                                <div className="grid grid-cols-3 gap-1 bg-white/[0.04] p-1 rounded-xl border border-white/[0.06]">
                                    {QUICK_METHODS.map((m) => {
                                        const active = method === m;
                                        return (
                                            <button
                                                key={m}
                                                type="button"
                                                onClick={() => {
                                                    setMethod(m);
                                                    if (m === 'Efectivo' && !bank) setBank('Efectivo en caja');
                                                }}
                                                className={`py-2 px-2 rounded-lg text-xs transition-all active:scale-[0.98] ${
                                                    active
                                                        ? 'bg-white text-black font-extrabold shadow-xs'
                                                        : 'text-neutral-300 hover:text-white hover:bg-white/5 font-semibold'
                                                }`}
                                            >
                                                {m}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Banco / Billetera + chips rápidos */}
                            <div>
                                <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                                    <Landmark className="w-3.5 h-3.5" />
                                    Banco o billetera
                                </label>
                                {method !== 'Efectivo' && (
                                    <div className="flex flex-wrap gap-1.5 mb-2">
                                        {QUICK_BANKS.map((b) => (
                                            <button
                                                key={b}
                                                type="button"
                                                onClick={() => setBank(b)}
                                                className={`text-[11px] px-2.5 py-1 rounded-lg border transition-all active:scale-95 ${
                                                    bank.toLowerCase() === b.toLowerCase()
                                                        ? 'bg-white text-black font-extrabold border-white'
                                                        : 'bg-white/[0.04] text-neutral-300 border-white/[0.08] hover:bg-white/[0.08]'
                                                }`}
                                            >
                                                {b}
                                            </button>
                                        ))}
                                    </div>
                                )}
                                <input
                                    required={method !== 'Efectivo'}
                                    type="text"
                                    placeholder={method === 'Efectivo' ? 'Efectivo en caja / entrega' : 'Ej. BAC, Ficohsa, Tengo...'}
                                    value={bank}
                                    onChange={(e) => setBank(e.target.value)}
                                    className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all"
                                />
                            </div>

                            {/* Fecha + Referencia */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                                        Fecha del pago
                                    </label>
                                    <input
                                        required
                                        type="date"
                                        value={date}
                                        onChange={(e) => setDate(e.target.value)}
                                        className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-sm text-white outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                                        Referencia / Recibo
                                    </label>
                                    <input
                                        required={method !== 'Efectivo'}
                                        type="text"
                                        placeholder={method === 'Efectivo' ? 'Opcional en efectivo' : '# de comprobante'}
                                        value={reference}
                                        onChange={(e) => setReference(e.target.value)}
                                        className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all"
                                    />
                                </div>
                            </div>

                            {/* Nota opcional del abono */}
                            <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                                    Nota interna del abono <span className="text-neutral-600 font-normal">(opcional)</span>
                                </label>
                                <input
                                    type="text"
                                    placeholder="Ej. Pagó resto mientras venía en tránsito"
                                    value={note}
                                    onChange={(e) => setNote(e.target.value)}
                                    maxLength={200}
                                    className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all"
                                />
                            </div>

                            {/* Control de estado logístico (desacoplado y transparente) */}
                            {suggestedStatus ? (
                                <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.08] cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        checked={advanceStatus}
                                        disabled={Boolean(forcedTargetStatus)}
                                        onChange={(e) => setAdvanceStatus(e.target.checked)}
                                        className="mt-0.5 w-4 h-4 rounded accent-white cursor-pointer"
                                    />
                                    <div className="min-w-0 text-xs">
                                        <p className="font-bold text-white flex items-center gap-1.5 flex-wrap">
                                            <span>Avanzar estado logístico a</span>
                                            <span className="inline-flex items-center gap-1 text-emerald-400">
                                                <ArrowRight className="w-3 h-3" />
                                                {getStatusLabel(suggestedStatus)}
                                            </span>
                                        </p>
                                        <p className="text-neutral-400 text-[11px] mt-0.5">
                                            {forcedTargetStatus
                                                ? 'Al confirmar este pago, el pedido avanzará automáticamente.'
                                                : 'Desmarca si solo deseas registrar este abono sin cambiar el estado actual.'}
                                        </p>
                                    </div>
                                </label>
                            ) : (
                                <div className="p-3 rounded-2xl bg-sky-500/[0.07] border border-sky-500/20 text-xs text-sky-300">
                                    El estado logístico se mantendrá en{' '}
                                    <strong className="text-white">{getStatusLabel(currentStatus)}</strong>.{' '}
                                    {willLiquidate && 'Al llegar, el paso de 2do pago quedará eximido automáticamente.'}
                                </div>
                            )}

                            {/* Aviso de correo automático */}
                            <div className="flex items-center gap-2 text-[11px] text-neutral-400 px-1">
                                <Mail className="w-3.5 h-3.5 text-primary shrink-0" />
                                <span>Se enviará automáticamente un correo al cliente confirmando este pago y su saldo actualizado.</span>
                            </div>

                            {/* Botones de acción */}
                            <div className="flex gap-2.5 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                                <button
                                    type="button"
                                    disabled={loading}
                                    onClick={onClose}
                                    className="flex-1 bg-white/5 hover:bg-white/10 active:scale-[0.98] text-neutral-300 hover:text-white border border-white/[0.08] rounded-xl px-4 py-3 text-xs sm:text-sm font-bold transition-all disabled:opacity-50"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="flex-[1.4] bg-white hover:bg-neutral-200 active:scale-[0.98] text-black font-extrabold rounded-xl px-4 py-3 text-xs sm:text-sm transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            Guardando...
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle2 className="w-4 h-4" />
                                            Confirmar pago
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
        </Portal>
    );
}
