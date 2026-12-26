'use client';

import { useState, useEffect } from 'react';
import { X, Tag, CheckCircle2, Loader2, AlertTriangle, Calculator } from 'lucide-react';
import toast from 'react-hot-toast';
import { motion, AnimatePresence, useReducedMotion } from '@/lib/motion';
import Portal from '@/components/ui/Portal';
import { updateOrderItemPriceAction } from '@/app/admin/actions';
import { getVariantCost } from '@/lib/catalog/variantCost';
import { OrderDetailItem, getItemDisplayName } from './types';

export interface EditItemPriceSheetProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    orderId: string;
    item: OrderDetailItem | null;
    currentTotal: number;
    verifiedPaidSum: number;
}

export default function EditItemPriceSheet({
    isOpen,
    onClose,
    onSuccess,
    orderId,
    item,
    currentTotal,
    verifiedPaidSum,
}: EditItemPriceSheetProps) {
    const prefersReducedMotion = useReducedMotion();
    const [unitPriceInput, setUnitPriceInput] = useState('');
    const [unitCostInput, setUnitCostInput] = useState('');
    const [reason, setReason] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isOpen && item) {
            setUnitPriceInput(String(Number(item.unit_price) || 0));
            const initialCost = item.unit_cost ?? getVariantCost(item.product_variants);
            setUnitCostInput(initialCost != null ? String(Number(initialCost)) : '');
            setReason('');
        }
    }, [isOpen, item]);

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !loading) onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, loading, onClose]);

    if (!item) return null;

    const currentUnitPrice = Number(item.unit_price) || 0;
    const currentStoredCost = item.unit_cost == null ? null : Number(item.unit_cost);
    const catalogVariantCost = getVariantCost(item.product_variants);
    const initialDisplayedCost = currentStoredCost ?? catalogVariantCost;
    const quantity = Number(item.quantity) || 1;
    const parsedNewPrice = unitPriceInput === '' ? NaN : parseFloat(unitPriceInput);
    const isValidPrice = !Number.isNaN(parsedNewPrice) && parsedNewPrice >= 0;
    const parsedNewCost = unitCostInput.trim() === '' ? null : parseFloat(unitCostInput);
    const isValidCost = parsedNewCost === null || (!Number.isNaN(parsedNewCost) && parsedNewCost >= 0);

    const diffPerUnit = isValidPrice ? parsedNewPrice - currentUnitPrice : 0;
    const totalDiff = Math.round(diffPerUnit * quantity * 100) / 100;
    const projectedTotal = Math.max(0, Math.round((currentTotal + totalDiff) * 100) / 100);
    const projectedRemaining = Math.max(0, Math.round((projectedTotal - verifiedPaidSum) * 100) / 100);
    const creditBalance = verifiedPaidSum > projectedTotal + 0.01
        ? Math.round((verifiedPaidSum - projectedTotal) * 100) / 100
        : 0;
    const priceChanged = isValidPrice && Math.abs(parsedNewPrice - currentUnitPrice) >= 0.01;
    const costChanged =
        isValidCost &&
        ((currentStoredCost === null && parsedNewCost !== null && (initialDisplayedCost === null || Math.abs(parsedNewCost - initialDisplayedCost) >= 0.01)) ||
            (currentStoredCost !== null && parsedNewCost === null) ||
            (currentStoredCost !== null && parsedNewCost !== null && Math.abs(parsedNewCost - currentStoredCost) >= 0.01));
    const hasChanged = priceChanged || costChanged;

    const effectiveCostForPreview = parsedNewCost ?? catalogVariantCost;
    const itemLineRevenue = isValidPrice ? Math.round(parsedNewPrice * quantity * 100) / 100 : 0;
    const itemLineProfit =
        effectiveCostForPreview != null
            ? Math.round((itemLineRevenue - effectiveCostForPreview * quantity) * 100) / 100
            : null;
    const itemMarginPct =
        itemLineProfit != null && itemLineRevenue > 0
            ? (itemLineProfit / itemLineRevenue) * 100
            : null;

    const applyPercentDiscount = (pct: number) => {
        const next = Math.max(0, Math.round(currentUnitPrice * (1 - pct / 100)));
        setUnitPriceInput(String(next));
        if (!reason) setReason(`Descuento comercial ${pct}%`);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!isValidPrice) {
            toast.error('Ingresa un precio válido (0 o mayor)');
            return;
        }
        if (!isValidCost) {
            toast.error('Ingresa un costo válido (0 o mayor)');
            return;
        }
        if (!hasChanged) {
            toast.error('No hay cambios para aplicar');
            return;
        }

        setLoading(true);
        try {
            const res = await updateOrderItemPriceAction({
                orderId,
                orderItemId: item.id,
                unitPrice: parsedNewPrice,
                ...(costChanged ? { unitCost: parsedNewCost } : {}),
                reason: reason.trim() || null,
            });

            if (!res.success) {
                toast.error(res.error || 'No se pudo actualizar el artículo');
                return;
            }

            toast.success(
                priceChanged && costChanged
                    ? 'Precio y costo actualizados en Contabilidad'
                    : costChanged
                        ? 'Costo proveedor actualizado en Contabilidad'
                        : 'Precio actualizado y sincronizado con contabilidad'
            );
            onSuccess();
            onClose();
        } catch (err) {
            console.error(err);
            toast.error('Error inesperado al actualizar el artículo');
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
                                <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0">
                                    <Tag className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                    <h2 className="text-base sm:text-lg font-black text-white tracking-tight">
                                        Ajustar precio y costo
                                    </h2>
                                    <p className="text-xs text-neutral-400 truncate">
                                        {getItemDisplayName(item)}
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
                            {/* Resumen del ítem */}
                            <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/[0.03] border border-white/[0.06]">
                                <div className="w-12 h-14 rounded-xl bg-white/5 border border-white/10 overflow-hidden shrink-0">
                                    {item.products?.image_url ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                            src={item.products.image_url}
                                            alt=""
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-[10px] text-neutral-600">
                                            —
                                        </div>
                                    )}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="text-xs font-bold text-white truncate">{getItemDisplayName(item)}</p>
                                    <p className="text-[11px] text-neutral-400 mt-0.5">
                                        Cantidad: <strong className="text-white">x{quantity}</strong> · Precio actual:{' '}
                                        <strong className="font-mono text-white">
                                            L {currentUnitPrice.toLocaleString('es-HN')}
                                        </strong>{' '}
                                        c/u
                                    </p>
                                </div>
                            </div>

                            {/* Ajustes rápidos */}
                            <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                                    Atajos comerciales
                                </label>
                                <div className="flex flex-wrap gap-1.5">
                                    {[10, 15, 20].map((pct) => (
                                        <button
                                            key={pct}
                                            type="button"
                                            onClick={() => applyPercentDiscount(pct)}
                                            className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] text-neutral-200 border border-white/[0.08] active:scale-95 transition-all"
                                        >
                                            -{pct}%
                                        </button>
                                    ))}
                                    {currentUnitPrice >= 100 && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setUnitPriceInput(String(Math.max(0, currentUnitPrice - 100)));
                                                if (!reason) setReason('Descuento comercial -L 100');
                                            }}
                                            className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] text-neutral-200 border border-white/[0.08] active:scale-95 transition-all"
                                        >
                                            -L 100
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setUnitPriceInput('0');
                                            setReason('Cortesía / Promoción comercial');
                                        }}
                                        className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 active:scale-95 transition-all"
                                    >
                                        L 0 (Cortesía)
                                    </button>
                                </div>
                            </div>

                            {/* Input nuevo precio y costo proveedor */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                                        Precio venta c/u (L)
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
                                            value={unitPriceInput}
                                            onChange={(e) => setUnitPriceInput(e.target.value)}
                                            className="w-full bg-black/50 border border-white/[0.1] rounded-xl pl-9 pr-3 py-3 text-lg font-black font-mono text-white outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                                        Costo prov. c/u (L)
                                    </label>
                                    <div className="relative">
                                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500 font-mono font-bold text-base">
                                            L
                                        </span>
                                        <input
                                            type="number"
                                            inputMode="decimal"
                                            step="0.01"
                                            min="0"
                                            placeholder={catalogVariantCost != null ? String(catalogVariantCost) : 'Sin costo'}
                                            value={unitCostInput}
                                            onChange={(e) => setUnitCostInput(e.target.value)}
                                            className="w-full bg-black/50 border border-white/[0.1] rounded-xl pl-9 pr-3 py-3 text-lg font-black font-mono text-white placeholder:text-neutral-600 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all"
                                        />
                                    </div>
                                    <p className="text-[10px] text-neutral-500 mt-1">
                                        {currentStoredCost != null
                                            ? 'Costo congelado solo para este pedido'
                                            : catalogVariantCost != null
                                                ? `Usa costo catálogo (L ${catalogVariantCost.toLocaleString('es-HN')})`
                                                : 'Solo afecta la ganancia de este pedido'}
                                    </p>
                                </div>
                            </div>

                            {/* Motivo */}
                            <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                                    Motivo del ajuste <span className="text-neutral-600 font-normal">(se registra en Notas)</span>
                                </label>
                                <input
                                    type="text"
                                    placeholder="Ej. Precio especial cliente frecuente, promo combo..."
                                    value={reason}
                                    onChange={(e) => setReason(e.target.value)}
                                    maxLength={180}
                                    className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all"
                                />
                            </div>

                            {/* Vista previa impacto financiero y contable */}
                            <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-2 text-xs">
                                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                                    <Calculator className="w-3.5 h-3.5 text-primary" />
                                    Impacto en Finanzas y Contabilidad
                                </div>
                                <div className="flex justify-between text-neutral-300">
                                    <span>Ajuste en pedido {quantity > 1 ? `(x${quantity})` : ''}</span>
                                    <span
                                        className={`font-mono font-bold ${
                                            totalDiff < 0
                                                ? 'text-amber-400'
                                                : totalDiff > 0
                                                    ? 'text-emerald-400'
                                                    : 'text-neutral-500'
                                        }`}
                                    >
                                        {totalDiff > 0 ? '+' : ''}
                                        L {totalDiff.toLocaleString('es-HN')}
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
                                {itemLineProfit != null && (
                                    <div className="flex justify-between pt-1.5 border-t border-white/[0.06]">
                                        <span className="text-neutral-400">Ganancia de este artículo</span>
                                        <span
                                            className={`font-mono font-bold ${
                                                itemLineProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                                            }`}
                                        >
                                            L {itemLineProfit.toLocaleString('es-HN')}
                                            {itemMarginPct != null ? ` (${itemMarginPct.toFixed(0)}%)` : ''}
                                        </span>
                                    </div>
                                )}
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

                            {/* Acciones */}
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
                                            Actualizando...
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle2 className="w-4 h-4" />
                                            Guardar cambios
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
