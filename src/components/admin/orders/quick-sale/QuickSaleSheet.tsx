'use client';

import { useState, useEffect, useMemo } from 'react';
import {
    X,
    Zap,
    Loader2,
    CheckCircle2,
    Trash2,
    Minus,
    Plus,
    Calendar,
    User,
    Truck,
    Landmark,
    Mail,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { motion, AnimatePresence, useReducedMotion } from '@/lib/motion';
import Portal from '@/components/ui/Portal';
import { createQuickSaleAction } from '@/app/admin/quick-sale-actions';
import {
    MANUAL_SALES_CHANNELS,
    DEFAULT_MANUAL_SALES_CHANNEL,
    QUICK_SALE_DELIVERY_STATUSES,
    type QuickSaleDeliveryStatus,
} from '@/lib/config/salesChannels';
import {
    QUICK_PAYMENT_METHODS,
    QUICK_BANKS,
    CASH_BANK_LABEL,
} from '@/lib/config/paymentQuickPicks';
import { calcDeposit } from '@/lib/config/orderPolicy';
import { HONDURAS_TIMEZONE } from '@/lib/utils';
import { buildQuickSaleReceipt, computeQuickSaleTotals } from '@/lib/sales/quickSale';
import QuickSaleItemAdder from './QuickSaleItemAdder';
import QuickSaleReceiptView from './QuickSaleReceiptView';
import type { QuickSaleDraftItem, QuickSaleSuccessResult } from './types';
import { useOrderPolicy } from '@/context/OrderPolicyContext';

export interface QuickSaleSheetProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

function getTodayHonduras(): string {
    return new Intl.DateTimeFormat('en-CA', { timeZone: HONDURAS_TIMEZONE }).format(new Date());
}

type ManualChannel = 'whatsapp' | 'instagram' | 'presencial';

export default function QuickSaleSheet({ isOpen, onClose, onSuccess }: QuickSaleSheetProps) {
    const policy = useOrderPolicy();
    const prefersReducedMotion = useReducedMotion();
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<QuickSaleSuccessResult | null>(null);

    // Datos principales
    const [salesChannel, setSalesChannel] = useState<ManualChannel>(
        DEFAULT_MANUAL_SALES_CHANNEL as ManualChannel
    );
    const [deliveryStatus, setDeliveryStatus] = useState<QuickSaleDeliveryStatus>('completed');
    const [saleDate, setSaleDate] = useState<string>(getTodayHonduras);
    const [items, setItems] = useState<QuickSaleDraftItem[]>([]);

    // Cliente
    const [customerName, setCustomerName] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [customerEmail, setCustomerEmail] = useState('');
    const [notifyByEmail, setNotifyByEmail] = useState(true);

    // Entrega y descuento
    const [hasShipping, setHasShipping] = useState(false);
    const [shippingCost, setShippingCost] = useState<string>(String(policy.shippingCost));
    const [shippingMunicipality, setShippingMunicipality] = useState('');
    const [shippingDepartment, setShippingDepartment] = useState('');
    const [shippingAddress, setShippingAddress] = useState('');
    const [discountAmount, setDiscountAmount] = useState<string>('');

    // Cobro
    const [payFull, setPayFull] = useState(true);
    const [paidInput, setPaidInput] = useState<string>('');
    const [method, setMethod] = useState<string>('Transferencia');
    const [bank, setBank] = useState<string>('');
    const [reference, setReference] = useState<string>('');
    const [note, setNote] = useState<string>('');

    const resetForm = () => {
        setResult(null);
        setSalesChannel(DEFAULT_MANUAL_SALES_CHANNEL as ManualChannel);
        setDeliveryStatus('completed');
        setSaleDate(getTodayHonduras());
        setItems([]);
        setCustomerName('');
        setCustomerPhone('');
        setCustomerEmail('');
        setNotifyByEmail(true);
        setHasShipping(false);
        setShippingCost(String(policy.shippingCost));
        setShippingMunicipality('');
        setShippingDepartment('');
        setShippingAddress('');
        setDiscountAmount('');
        setPayFull(true);
        setPaidInput('');
        setMethod('Transferencia');
        setBank('');
        setReference('');
        setNote('');
    };

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !loading) onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, loading, onClose]);

    const parsedShipping = hasShipping ? Math.max(0, parseFloat(shippingCost) || 0) : 0;
    const parsedDiscount = Math.max(0, parseFloat(discountAmount) || 0);

    const draftTotals = useMemo(() => {
        const lines = items.map((i) => ({
            label: i.label,
            quantity: i.quantity,
            unitPrice: i.unitPrice,
            unitCost: i.unitCost,
        }));
        const pre = computeQuickSaleTotals({ lines, discount: parsedDiscount, shipping: parsedShipping, paid: 0 });
        const paid = payFull ? pre.total : Math.max(0, parseFloat(paidInput) || 0);
        return computeQuickSaleTotals({ lines, discount: parsedDiscount, shipping: parsedShipping, paid });
    }, [items, parsedDiscount, parsedShipping, payFull, paidInput]);

    const updateItem = (uid: string, patch: Partial<QuickSaleDraftItem>) => {
        setItems((prev) => prev.map((it) => (it.uid === uid ? { ...it, ...patch } : it)));
    };

    const removeItem = (uid: string) => {
        setItems((prev) => prev.filter((it) => it.uid !== uid));
    };

    const handleClose = () => {
        if (loading) return;
        onClose();
        if (result) {
            // Limpiar al cerrar tras un registro exitoso
            setTimeout(resetForm, 250);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (items.length === 0) {
            toast.error('Agrega al menos un artículo a la venta');
            return;
        }
        if (!customerName.trim()) {
            toast.error('Ingresa el nombre del cliente');
            return;
        }
        if (draftTotals.total <= 0) {
            toast.error('El total de la venta debe ser mayor a 0');
            return;
        }
        if (draftTotals.paid > draftTotals.total + 0.01) {
            toast.error('El monto cobrado no puede superar el total');
            return;
        }

        const effectiveBank = bank.trim() || (method === 'Efectivo' ? CASH_BANK_LABEL : null);
        const cleanEmail = customerEmail.trim();

        setLoading(true);
        try {
            const res = await createQuickSaleAction({
                salesChannel,
                deliveryStatus,
                saleDate,
                customer: {
                    name: customerName.trim(),
                    phone: customerPhone.trim() || null,
                    email: cleanEmail || null,
                },
                shipping: {
                    cost: parsedShipping,
                    department: hasShipping ? shippingDepartment.trim() || null : null,
                    municipality: hasShipping ? shippingMunicipality.trim() || null : null,
                    address: hasShipping ? shippingAddress.trim() || null : 'Retiro en persona',
                },
                discountAmount: parsedDiscount,
                items: items.map((i) => ({
                    product_id: i.productId,
                    variant_id: i.variantId,
                    size_id: i.sizeId,
                    item_label: i.source === 'custom' ? i.label : null,
                    quantity: i.quantity,
                    unit_price: i.unitPrice,
                    unit_cost: i.unitCost,
                })),
                payment: {
                    amount: draftTotals.paid,
                    method,
                    bank: effectiveBank,
                    reference: reference.trim() || null,
                },
                note: note.trim() || null,
                notifyByEmail: Boolean(cleanEmail) && notifyByEmail,
            });

            if (!res.success || !res.orderId || !res.orderRef) {
                toast.error(res.error || 'No se pudo registrar la venta');
                return;
            }

            const deliveryLabel =
                QUICK_SALE_DELIVERY_STATUSES.find((s) => s.value === deliveryStatus)?.label || deliveryStatus;

            const receiptText = buildQuickSaleReceipt({
                orderRef: res.orderRef,
                customerName: customerName.trim(),
                lines: items.map((i) => ({
                    label: i.label,
                    quantity: i.quantity,
                    unitPrice: i.unitPrice,
                    unitCost: i.unitCost,
                })),
                totals: draftTotals,
                deliveryLabel,
            });

            setResult({
                orderId: res.orderId,
                orderRef: res.orderRef,
                customerName: customerName.trim(),
                customerPhone: customerPhone.trim() || null,
                customerEmail: cleanEmail || null,
                receiptText,
                emailSent: Boolean(cleanEmail) && notifyByEmail && draftTotals.paid > 0,
            });

            toast.success(`Venta #${res.orderRef} registrada`);
            onSuccess();
        } catch (err) {
            console.error(err);
            toast.error('Error inesperado al registrar la venta');
        } finally {
            setLoading(false);
        }
    };

    const hasMissingItemCost = items.some((i) => i.unitCost == null);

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
                        onClick={handleClose}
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
                            className="w-full sm:max-w-xl bg-[#0a0c10] border-t sm:border border-white/[0.12] rounded-t-3xl sm:rounded-3xl shadow-2xl relative overflow-hidden max-h-[94dvh] flex flex-col before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/25 before:to-transparent"
                        >
                            {/* Grab handle móvil */}
                            <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
                                <span className="w-10 h-1 rounded-full bg-white/20" />
                            </div>

                            {/* Header */}
                            <div className="flex items-start justify-between gap-3 px-5 pt-3 sm:pt-5 pb-4 border-b border-white/[0.06] shrink-0">
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="p-2 rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
                                        <Zap className="w-4 h-4" />
                                    </div>
                                    <div className="min-w-0">
                                        <h2 className="text-base sm:text-lg font-black text-white tracking-tight truncate">
                                            {result ? 'Recibo de venta' : 'Venta rápida · Entrega inmediata'}
                                        </h2>
                                        <p className="text-xs text-neutral-400">
                                            {result
                                                ? 'Lista para compartir con tu cliente'
                                                : 'Entra directo a Pedidos, Clientes y Contabilidad'}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    disabled={loading}
                                    onClick={handleClose}
                                    className="p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-white/10 active:scale-95 transition-all shrink-0"
                                    aria-label="Cerrar"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            {result ? (
                                <QuickSaleReceiptView
                                    result={result}
                                    onRegisterAnother={resetForm}
                                    onClose={handleClose}
                                />
                            ) : (
                                <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-5">
                                    {/* 1. Canal, Estado y Fecha */}
                                    <div className="space-y-3">
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div>
                                                <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                                                    Canal de venta
                                                </label>
                                                <div className="grid grid-cols-3 gap-1 bg-white/[0.04] p-1 rounded-xl border border-white/[0.06]">
                                                    {MANUAL_SALES_CHANNELS.map((ch) => (
                                                        <button
                                                            key={ch.value}
                                                            type="button"
                                                            onClick={() => setSalesChannel(ch.value as ManualChannel)}
                                                            className={`py-1.5 px-2 rounded-lg text-xs transition-all active:scale-[0.98] ${
                                                                salesChannel === ch.value
                                                                    ? 'bg-white text-black font-extrabold shadow-xs'
                                                                    : 'text-neutral-300 hover:text-white hover:bg-white/5 font-semibold'
                                                            }`}
                                                        >
                                                            {ch.label}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>

                                            <div>
                                                <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                                                    <Calendar className="w-3.5 h-3.5" />
                                                    Fecha de venta
                                                </label>
                                                <input
                                                    required
                                                    type="date"
                                                    value={saleDate}
                                                    max={getTodayHonduras()}
                                                    onChange={(e) => setSaleDate(e.target.value)}
                                                    className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3 py-2 text-xs sm:text-sm text-white outline-none focus:border-white/30 transition-all"
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                                                Estado de entrega
                                            </label>
                                            <div className="grid grid-cols-3 gap-1 bg-white/[0.04] p-1 rounded-xl border border-white/[0.06]">
                                                {QUICK_SALE_DELIVERY_STATUSES.map((st) => (
                                                    <button
                                                        key={st.value}
                                                        type="button"
                                                        onClick={() => setDeliveryStatus(st.value)}
                                                        className={`py-1.5 px-2 rounded-lg text-xs transition-all active:scale-[0.98] ${
                                                            deliveryStatus === st.value
                                                                ? 'bg-white text-black font-extrabold shadow-xs'
                                                                : 'text-neutral-300 hover:text-white hover:bg-white/5 font-semibold'
                                                        }`}
                                                    >
                                                        {st.label}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>

                                    {/* 2. Artículos */}
                                    <div className="pt-4 border-t border-white/[0.06] space-y-3">
                                        <div className="flex items-baseline justify-between">
                                            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                                                Artículos ({items.reduce((s, i) => s + i.quantity, 0)})
                                            </span>
                                            {items.length > 0 && (
                                                <span className="text-xs font-mono font-bold text-white">
                                                    Subtotal L {draftTotals.subtotal.toLocaleString('es-HN')}
                                                </span>
                                            )}
                                        </div>

                                        <QuickSaleItemAdder onAddItem={(item) => setItems((prev) => [...prev, item])} />

                                        {items.length > 0 && (
                                            <div className="divide-y divide-white/[0.06] pt-1">
                                                {items.map((item) => (
                                                    <div key={item.uid} className="py-3 space-y-2">
                                                        <div className="flex items-start justify-between gap-2">
                                                            <p className="text-xs sm:text-sm font-bold text-white leading-snug min-w-0">
                                                                {item.label}
                                                            </p>
                                                            <button
                                                                type="button"
                                                                onClick={() => removeItem(item.uid)}
                                                                className="p-1 text-neutral-500 hover:text-rose-400 transition-colors shrink-0"
                                                                aria-label="Quitar artículo"
                                                            >
                                                                <Trash2 className="w-3.5 h-3.5" />
                                                            </button>
                                                        </div>

                                                        <div className="grid grid-cols-12 gap-2 items-center">
                                                            {/* Cantidad */}
                                                            <div className="col-span-4 inline-flex items-center justify-between bg-black/40 border border-white/[0.08] rounded-xl px-1.5 py-1">
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        updateItem(item.uid, {
                                                                            quantity: Math.max(1, item.quantity - 1),
                                                                        })
                                                                    }
                                                                    className="p-1 text-neutral-400 hover:text-white"
                                                                    aria-label="Disminuir"
                                                                >
                                                                    <Minus className="w-3 h-3" />
                                                                </button>
                                                                <span className="text-xs font-mono font-bold text-white">
                                                                    {item.quantity}
                                                                </span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        updateItem(item.uid, {
                                                                            quantity: Math.min(99, item.quantity + 1),
                                                                        })
                                                                    }
                                                                    className="p-1 text-neutral-400 hover:text-white"
                                                                    aria-label="Aumentar"
                                                                >
                                                                    <Plus className="w-3 h-3" />
                                                                </button>
                                                            </div>

                                                            {/* Precio unitario */}
                                                            <div className="col-span-4 relative">
                                                                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] text-neutral-500 font-bold">
                                                                    L
                                                                </span>
                                                                <input
                                                                    type="number"
                                                                    inputMode="decimal"
                                                                    step="0.01"
                                                                    min="0"
                                                                    aria-label="Precio de venta"
                                                                    value={item.unitPrice || ''}
                                                                    onChange={(e) =>
                                                                        updateItem(item.uid, {
                                                                            unitPrice: Math.max(0, parseFloat(e.target.value) || 0),
                                                                        })
                                                                    }
                                                                    placeholder="Venta"
                                                                    className="w-full bg-black/40 border border-white/[0.08] rounded-xl pl-6 pr-2 py-1.5 text-xs font-mono font-bold text-white outline-none focus:border-white/30"
                                                                />
                                                            </div>

                                                            {/* Costo proveedor unitario */}
                                                            <div className="col-span-4 relative">
                                                                <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-neutral-500">
                                                                    C:
                                                                </span>
                                                                <input
                                                                    type="number"
                                                                    inputMode="decimal"
                                                                    step="0.01"
                                                                    min="0"
                                                                    aria-label="Costo proveedor"
                                                                    value={item.unitCost ?? ''}
                                                                    onChange={(e) =>
                                                                        updateItem(item.uid, {
                                                                            unitCost:
                                                                                e.target.value.trim() === ''
                                                                                    ? null
                                                                                    : Math.max(0, parseFloat(e.target.value) || 0),
                                                                        })
                                                                    }
                                                                    placeholder="Costo"
                                                                    className="w-full bg-black/40 border border-white/[0.08] rounded-xl pl-6 pr-2 py-1.5 text-xs font-mono text-neutral-300 placeholder:text-neutral-600 outline-none focus:border-white/30"
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    {/* 3. Cliente */}
                                    <div className="pt-4 border-t border-white/[0.06] space-y-2.5">
                                        <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                                            <User className="w-3.5 h-3.5" />
                                            Cliente
                                        </span>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                            <input
                                                required
                                                type="text"
                                                placeholder="Nombre del cliente *"
                                                value={customerName}
                                                onChange={(e) => setCustomerName(e.target.value)}
                                                className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30 transition-all"
                                            />
                                            <input
                                                type="tel"
                                                placeholder="WhatsApp (ej. 9988-7766)"
                                                value={customerPhone}
                                                onChange={(e) => setCustomerPhone(e.target.value)}
                                                className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30 transition-all"
                                            />
                                        </div>
                                        <input
                                            type="email"
                                            placeholder="Correo electrónico (opcional — envía recibo)"
                                            value={customerEmail}
                                            onChange={(e) => setCustomerEmail(e.target.value)}
                                            className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30 transition-all"
                                        />
                                        {customerEmail.trim().length > 0 && (
                                            <label className="flex items-center gap-2 text-xs text-neutral-300 cursor-pointer select-none px-0.5">
                                                <input
                                                    type="checkbox"
                                                    checked={notifyByEmail}
                                                    onChange={(e) => setNotifyByEmail(e.target.checked)}
                                                    className="w-4 h-4 rounded accent-white cursor-pointer"
                                                />
                                                <Mail className="w-3.5 h-3.5 text-primary shrink-0" />
                                                <span>Enviar confirmación al correo del cliente</span>
                                            </label>
                                        )}
                                    </div>

                                    {/* 4. Entrega y Descuento */}
                                    <div className="pt-4 border-t border-white/[0.06] space-y-3">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                                                <Truck className="w-3.5 h-3.5" />
                                                Entrega y ajuste
                                            </span>
                                            <div className="inline-flex items-center gap-1 bg-white/[0.04] p-0.5 rounded-xl border border-white/[0.06]">
                                                <button
                                                    type="button"
                                                    onClick={() => setHasShipping(false)}
                                                    className={`px-2.5 py-1 rounded-lg text-[11px] transition-all ${
                                                        !hasShipping
                                                            ? 'bg-white text-black font-extrabold'
                                                            : 'text-neutral-400 hover:text-white font-semibold'
                                                    }`}
                                                >
                                                    Retiro / Sin envío
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setHasShipping(true)}
                                                    className={`px-2.5 py-1 rounded-lg text-[11px] transition-all ${
                                                        hasShipping
                                                            ? 'bg-white text-black font-extrabold'
                                                            : 'text-neutral-400 hover:text-white font-semibold'
                                                    }`}
                                                >
                                                    Con envío
                                                </button>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-2.5">
                                            {hasShipping && (
                                                <div>
                                                    <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                                                        Envío cobrado (L)
                                                    </label>
                                                    <input
                                                        type="number"
                                                        inputMode="decimal"
                                                        step="0.01"
                                                        min="0"
                                                        value={shippingCost}
                                                        onChange={(e) => setShippingCost(e.target.value)}
                                                        className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3 py-2 text-sm font-mono text-white outline-none focus:border-white/30"
                                                    />
                                                </div>
                                            )}
                                            <div className={hasShipping ? '' : 'col-span-2'}>
                                                <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                                                    Descuento (L, opcional)
                                                </label>
                                                <input
                                                    type="number"
                                                    inputMode="decimal"
                                                    step="0.01"
                                                    min="0"
                                                    placeholder="0"
                                                    value={discountAmount}
                                                    onChange={(e) => setDiscountAmount(e.target.value)}
                                                    className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3 py-2 text-sm font-mono text-white placeholder:text-neutral-600 outline-none focus:border-white/30"
                                                />
                                            </div>
                                        </div>

                                        {hasShipping && (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                                <input
                                                    type="text"
                                                    placeholder="Ciudad / Municipio"
                                                    value={shippingMunicipality}
                                                    onChange={(e) => setShippingMunicipality(e.target.value)}
                                                    className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3 py-2 text-xs sm:text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30"
                                                />
                                                <input
                                                    type="text"
                                                    placeholder="Departamento"
                                                    value={shippingDepartment}
                                                    onChange={(e) => setShippingDepartment(e.target.value)}
                                                    className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3 py-2 text-xs sm:text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30"
                                                />
                                                <input
                                                    type="text"
                                                    placeholder="Dirección o referencia (opcional)"
                                                    value={shippingAddress}
                                                    onChange={(e) => setShippingAddress(e.target.value)}
                                                    className="sm:col-span-2 w-full bg-black/40 border border-white/[0.08] rounded-xl px-3 py-2 text-xs sm:text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30"
                                                />
                                            </div>
                                        )}
                                    </div>

                                    {/* 5. Cobro y Margen en vivo */}
                                    <div className="pt-4 border-t border-white/[0.06] space-y-3">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                                                <Landmark className="w-3.5 h-3.5" />
                                                Cobro
                                            </span>
                                            <div className="inline-flex items-center gap-1 bg-white/[0.04] p-0.5 rounded-xl border border-white/[0.06]">
                                                <button
                                                    type="button"
                                                    onClick={() => setPayFull(true)}
                                                    className={`px-2.5 py-1 rounded-lg text-[11px] transition-all ${
                                                        payFull
                                                            ? 'bg-white text-black font-extrabold'
                                                            : 'text-neutral-400 hover:text-white font-semibold'
                                                    }`}
                                                >
                                                    Pagado 100%
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setPayFull(false);
                                                        setPaidInput(
                                                            draftTotals.total > 0
                                                                ? String(calcDeposit(draftTotals.total - parsedShipping, policy))
                                                                : ''
                                                        );
                                                    }}
                                                    className={`px-2.5 py-1 rounded-lg text-[11px] transition-all ${
                                                        !payFull
                                                            ? 'bg-white text-black font-extrabold'
                                                            : 'text-neutral-400 hover:text-white font-semibold'
                                                    }`}
                                                >
                                                    Abono parcial
                                                </button>
                                            </div>
                                        </div>

                                        {!payFull && (
                                            <div className="relative">
                                                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 font-mono font-bold text-sm">
                                                    L
                                                </span>
                                                <input
                                                    type="number"
                                                    inputMode="decimal"
                                                    step="0.01"
                                                    min="0"
                                                    placeholder="Monto recibido hoy"
                                                    value={paidInput}
                                                    onChange={(e) => setPaidInput(e.target.value)}
                                                    className="w-full bg-black/50 border border-white/[0.1] rounded-xl pl-8 pr-4 py-2.5 text-base font-black font-mono text-white placeholder:text-neutral-600 outline-none focus:border-white/30"
                                                />
                                            </div>
                                        )}

                                        {/* Método */}
                                        <div className="grid grid-cols-3 gap-1 bg-white/[0.04] p-1 rounded-xl border border-white/[0.06]">
                                            {QUICK_PAYMENT_METHODS.map((m) => (
                                                <button
                                                    key={m}
                                                    type="button"
                                                    onClick={() => {
                                                        setMethod(m);
                                                        if (m === 'Efectivo' && !bank) setBank(CASH_BANK_LABEL);
                                                    }}
                                                    className={`py-2 px-2 rounded-lg text-xs transition-all active:scale-[0.98] ${
                                                        method === m
                                                            ? 'bg-white text-black font-extrabold shadow-xs'
                                                            : 'text-neutral-300 hover:text-white hover:bg-white/5 font-semibold'
                                                    }`}
                                                >
                                                    {m}
                                                </button>
                                            ))}
                                        </div>

                                        {/* Banco + Referencia */}
                                        {method !== 'Efectivo' && (
                                            <div className="flex flex-wrap gap-1.5">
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

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                            <input
                                                type="text"
                                                placeholder={method === 'Efectivo' ? CASH_BANK_LABEL : 'Banco o billetera (opcional)'}
                                                value={bank}
                                                onChange={(e) => setBank(e.target.value)}
                                                className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2 text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30"
                                            />
                                            <input
                                                type="text"
                                                placeholder="Referencia / Recibo (opcional)"
                                                value={reference}
                                                onChange={(e) => setReference(e.target.value)}
                                                className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2 text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30"
                                            />
                                        </div>

                                        <input
                                            type="text"
                                            placeholder="Nota interna (ej. Proveedor / detalles de entrega)"
                                            value={note}
                                            onChange={(e) => setNote(e.target.value)}
                                            maxLength={300}
                                            className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30"
                                        />
                                    </div>

                                    {/* Resumen financiero limpio */}
                                    <div className="pt-3.5 border-t border-white/[0.08] flex flex-wrap items-baseline justify-between gap-2 text-xs">
                                        <div className="space-x-2 text-neutral-400">
                                            <span>
                                                Total{' '}
                                                <strong className="text-white font-mono text-sm">
                                                    L {draftTotals.total.toLocaleString('es-HN')}
                                                </strong>
                                            </span>
                                            {draftTotals.productCost > 0 && (
                                                <>
                                                    <span className="text-white/20">·</span>
                                                    <span>
                                                        Costo{' '}
                                                        <strong className="text-neutral-200 font-mono">
                                                            L {draftTotals.productCost.toLocaleString('es-HN')}
                                                        </strong>
                                                    </span>
                                                    <span className="text-white/20">·</span>
                                                    <span className="text-emerald-400 font-bold font-mono">
                                                        Ganancia L {draftTotals.profit.toLocaleString('es-HN')}
                                                    </span>
                                                </>
                                            )}
                                        </div>
                                        {draftTotals.remaining > 0.01 && (
                                            <span className="text-amber-400 font-mono font-bold">
                                                Pendiente L {draftTotals.remaining.toLocaleString('es-HN')}
                                            </span>
                                        )}
                                    </div>

                                    {items.length > 0 && hasMissingItemCost && (
                                        <p className="text-[11px] text-amber-300/80">
                                            Algún artículo no tiene costo proveedor cargado — agrega el costo si quieres margen exacto en Contabilidad.
                                        </p>
                                    )}

                                    {/* CTA principal */}
                                    <div className="flex gap-2.5 pt-1 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                                        <button
                                            type="button"
                                            disabled={loading}
                                            onClick={handleClose}
                                            className="flex-1 bg-white/5 hover:bg-white/10 active:scale-[0.98] text-neutral-300 hover:text-white border border-white/[0.08] rounded-xl px-4 py-3 text-xs sm:text-sm font-bold transition-all disabled:opacity-50"
                                        >
                                            Cancelar
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={loading || items.length === 0}
                                            className="flex-[1.5] bg-white hover:bg-neutral-200 active:scale-[0.98] text-black font-extrabold rounded-xl px-4 py-3 text-xs sm:text-sm transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-45"
                                        >
                                            {loading ? (
                                                <>
                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                    Registrando...
                                                </>
                                            ) : (
                                                <>
                                                    <CheckCircle2 className="w-4 h-4" />
                                                    {draftTotals.total > 0
                                                        ? `Registrar venta · L ${draftTotals.total.toLocaleString('es-HN')}`
                                                        : 'Registrar venta'}
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </form>
                            )}
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </Portal>
    );
}
