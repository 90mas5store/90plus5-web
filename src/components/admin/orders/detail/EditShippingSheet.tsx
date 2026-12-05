'use client';

import { useState, useEffect } from 'react';
import { X, Truck, CheckCircle2, Loader2, AlertTriangle, Calculator } from 'lucide-react';
import toast from 'react-hot-toast';
import { motion, AnimatePresence, useReducedMotion } from '@/lib/motion';
import Portal from '@/components/ui/Portal';
import { updateOrderShippingCostAction } from '@/app/admin/actions';
import { BUSINESS_LOGIC } from '@/lib/constants';

export interface EditShippingSheetProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    orderId: string;
    currentShippingCost: number;
    currentTotal: number;
    verifiedPaidSum: number;
    destinationLabel: string;
}

const STANDARD_SHIPPING = BUSINESS_LOGIC.FEES.SHIPPING_COST;

export default function EditShippingSheet({
    isOpen,
    onClose,
    onSuccess,
    orderId,
    currentShippingCost,
    currentTotal,
    verifiedPaidSum,
    destinationLabel,
}: EditShippingSheetProps) {
    const prefersReducedMotion = useReducedMotion();
    const [shippingInput, setShippingInput] = useState('');
    const [reason, setReason] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setShippingInput(String(currentShippingCost));
            setReason('');
        }
    }, [isOpen, currentShippingCost]);

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !loading) onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, loading, onClose]);

    const parsedShipping = shippingInput === '' ? NaN : parseFloat(shippingInput);
    const isValid = !Number.isNaN(parsedShipping) && parsedShipping >= 0;
    const diff = isValid ? Math.round((parsedShipping - currentShippingCost) * 100) / 100 : 0;
    const projectedTotal = Math.max(0, Math.round((currentTotal + diff) * 100) / 100);
    const projectedRemaining = Math.max(0, Math.round((projectedTotal - verifiedPaidSum) * 100) / 100);
    const creditBalance = verifiedPaidSum > projectedTotal + 0.01
        ? Math.round((verifiedPaidSum - projectedTotal) * 100) / 100
        : 0;
    const hasChanged = isValid && Math.abs(parsedShipping - currentShippingCost) >= 0.01;

    const quickPresets = [
        { label: 'Gratis (L 0)', value: 0, reasonHint: 'Envío gratis / Cortesía' },
        { label: 'L 100', value: 100, reasonHint: 'Tarifa especial de envío' },
        { label: `L ${STANDARD_SHIPPING} (Estándar)`, value: STANDARD_SHIPPING, reasonHint: 'Tarifa estándar de envío' },
        { label: 'L 180', value: 180, reasonHint: 'Envío zona extendida' },
        { label: 'L 200', value: 200, reasonHint: 'Envío especial / express' },
    ];

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!isValid) {
            toast.error('Ingresa un monto de envío válido (0 o mayor)');
            return;
        }
        if (!hasChanged) {
            toast.error('El costo de envío es igual al actual');
            return;
        }

        setLoading(true);
        try {
            const res = await updateOrderShippingCostAction({
                orderId,
                shippingCost: parsedShipping,
                reason: reason.trim() || null,
            });

            if (!res.success) {
                toast.error(res.error || 'No se pudo actualizar el envío');
                return;
            }

            toast.success('Envío actualizado y sincronizado con contabilidad');
            onSuccess();
            onClose();
        } catch (err) {
            console.error(err);
            toast.error('Error inesperado al actualizar el envío');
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
                        className="w-full sm:max-w-md bg-[#0a0c10] border-t sm:border border-white/[0.12] rounded-t-3xl sm:rounded-3xl shadow-2xl relative overflow-hidden max-h-[92dvh] flex flex-col before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/25 before:to-transparent"
                    >
                        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
                            <span className="w-10 h-1 rounded-full bg-white/20" />
                        </div>

                        {/* Header */}
                        <div className="flex items-start justify-between gap-3 px-5 pt-3 sm:pt-5 pb-4 border-b border-white/[0.06] shrink-0">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20 shrink-0">
                                    <Truck className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                    <h2 className="text-base sm:text-lg font-black text-white tracking-tight">
                                        Ajustar costo de envío
                                    </h2>
                                    <p className="text-xs text-neutral-400 truncate">
                                        {destinationLabel || 'Destino de entrega'} · Actual:{' '}
                                        <strong className="font-mono text-white">
                                            {currentShippingCost > 0
                                                ? `L ${currentShippingCost.toLocaleString('es-HN')}`
                                                : 'Gratis'}
                                        </strong>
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

                        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-4">
                            {/* Atajos de tarifa */}
                            <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                                    Tarifas rápidas
                                </label>
                                <div className="flex flex-wrap gap-1.5">
                                    {quickPresets.map((preset) => {
                                        const isSelected = isValid && Math.abs(parsedShipping - preset.value) < 0.01;
                                        return (
                                            <button
                                                key={preset.value}
                                                type="button"
                                                onClick={() => {
                                                    setShippingInput(String(preset.value));
                                                    if (!reason) setReason(preset.reasonHint);
                                                }}
                                                className={`text-[11px] font-bold px-2.5 py-1.5 rounded-lg border active:scale-95 transition-all ${
                                                    isSelected
                                                        ? 'bg-white text-black border-white'
                                                        : preset.value === 0
                                                            ? 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/20'
                                                            : 'bg-white/[0.05] hover:bg-white/[0.12] text-neutral-200 border-white/[0.08]'
                                                }`}
                                            >
                                                {preset.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Input monto de envío */}
                            <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                                    Nuevo costo de envío (L)
                                </label>
                                <div className="relative">
                                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 font-mono font-bold text-base">
                                        L
                                    </span>
                                    <input
                                        required
                                        type="number"
                                        inputMode="decimal"
                                        step="0.01"
                                        min="0"
                                        value={shippingInput}
                                        onChange={(e) => setShippingInput(e.target.value)}
                                        className="w-full bg-black/50 border border-white/[0.1] rounded-xl pl-9 pr-4 py-3 text-xl font-black font-mono text-white outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all"
                                    />
                                </div>
                            </div>

                            {/* Motivo */}
                            <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                                    Motivo <span className="text-neutral-600 font-normal">(se registra en Notas)</span>
                                </label>
                                <input
                                    type="text"
                                    placeholder="Ej. Entrega personal, envío gratis promo, recargo zona..."
                                    value={reason}
                                    onChange={(e) => setReason(e.target.value)}
                                    maxLength={180}
                                    className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all"
                                />
                            </div>

                            {/* Vista previa impacto financiero */}
                            <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-2 text-xs">
                                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                                    <Calculator className="w-3.5 h-3.5 text-primary" />
                                    Impacto en Finanzas y Contabilidad
                                </div>
                                <div className="flex justify-between text-neutral-300">
                                    <span>Ajuste de envío</span>
                                    <span
                                        className={`font-mono font-bold ${
                                            diff < 0
                                                ? 'text-amber-400'
                                                : diff > 0
                                                    ? 'text-emerald-400'
                                                    : 'text-neutral-500'
                                        }`}
                                    >
                                        {diff > 0 ? '+' : ''}
                                        L {diff.toLocaleString('es-HN')}
                                    </span>
                                </div>
                                <div className="flex justify-between text-neutral-300">
                                    <span>Nuevo total del pedido</span>
                                    <span className="font-mono font-black text-white">
                                        L {projectedTotal.toLocaleString('es-HN')}
                                    </span>
                                </div>
                                <div className="flex justify-between pt-1.5 border-t border-white/[0.06]">
                                    <span className="text-neutral-400">Nuevo saldo pendiente</span>
                                    <span className="font-mono font-bold text-emerald-400">
                                        L {projectedRemaining.toLocaleString('es-HN')}
                                    </span>
                                </div>
                            </div>

                            {creditBalance > 0 && (
                                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300">
                                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                                    <span>
                                        El cliente ya pagó L {verifiedPaidSum.toLocaleString('es-HN')}. Con este ajuste quedará un{' '}
                                        <strong>saldo a favor de L {creditBalance.toLocaleString('es-HN')}</strong>.
                                    </span>
                                </div>
                            )}

                            <div className="flex gap-2.5 pt-1 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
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
                                    disabled={loading || !hasChanged}
                                    className="flex-[1.4] bg-white hover:bg-neutral-200 active:scale-[0.98] text-black font-extrabold rounded-xl px-4 py-3 text-xs sm:text-sm transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-40"
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            Guardando...
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle2 className="w-4 h-4" />
                                            Aplicar envío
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
