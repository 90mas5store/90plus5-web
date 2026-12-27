'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import {
    ArrowLeft,
    ArrowRight,
    Check,
    CreditCard,
    Loader2,
    MessageCircle,
    MoreHorizontal,
    Package,
    XCircle,
    Ban,
    AlertTriangle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { updateOrderStatus } from '@/app/admin/actions';
import CopyButton from '@/components/admin/CopyButton';
import OrderStatusBadge, { getStatusLabel } from '@/components/admin/OrderStatusBadge';
import { formatDate, HONDURAS_TIMEZONE } from '@/lib/utils';
import {
    IMMEDIATE_LIFECYCLE_STEPS,
    ORDER_LIFECYCLE_STEPS,
    OrderDetailData,
    buildContextualWhatsAppUrl,
    getNextLogicalStatus,
    isCancelledOrder,
    normalizeOrderStatus,
} from './types';
import { getSalesChannelLabel, isImmediateFulfillment } from '@/lib/config/salesChannels';
import { useOrderPolicy } from '@/context/OrderPolicyContext';
import { calcDeposit } from '@/lib/config/orderPolicy';

export interface OrderDetailHeaderProps {
    order: OrderDetailData;
    verifiedPaidSum: number;
    remainingBalance: number;
    overpaidAmount: number;
    onOpenPaymentSheet: (opts?: { forcedTargetStatus?: string | null }) => void;
    onOrderUpdated: () => void;
}

export default function OrderDetailHeader({
    order,
    verifiedPaidSum,
    remainingBalance,
    overpaidAmount,
    onOpenPaymentSheet,
    onOrderUpdated,
}: OrderDetailHeaderProps) {
    const policy = useOrderPolicy();
    const [updatingStatus, setUpdatingStatus] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const [confirmCancel, setConfirmCancel] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    const normalized = normalizeOrderStatus(order.status);
    const cancelled = isCancelledOrder(order.status);
    const isImmediate = isImmediateFulfillment(order.fulfillment_type);
    const lifecycleSteps = isImmediate ? IMMEDIATE_LIFECYCLE_STEPS : ORDER_LIFECYCLE_STEPS;
    const isFullyPaid = remainingBalance <= 0.01 && order.total_amount > 0;
    const depositDue = order.deposit_amount || calcDeposit(order.total_amount, policy);
    const nextStep = getNextLogicalStatus(order.status, isFullyPaid, order.fulfillment_type);
    const currentStepIdx = lifecycleSteps.findIndex((s) => s.key === normalized);
    const shortId = order.id.slice(0, 8).toUpperCase();

    const whatsappUrl = buildContextualWhatsAppUrl({
        id: order.id,
        customer_name: order.customer_name,
        customer_phone: order.customer_phone,
        status: order.status,
        remainingBalance,
    });

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setMenuOpen(false);
                setConfirmCancel(false);
            }
        };
        if (menuOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [menuOpen]);

    const executeStatusTransition = async (targetStatus: string) => {
        if (targetStatus === order.status || updatingStatus) return;

        if (targetStatus === 'deposit_paid' && !isFullyPaid && verifiedPaidSum < depositDue - 1) {
            setMenuOpen(false);
            onOpenPaymentSheet({ forcedTargetStatus: 'deposit_paid' });
            return;
        }

        if (!isImmediate && targetStatus === 'shipped_to_costumer' && !isFullyPaid) {
            setMenuOpen(false);
            onOpenPaymentSheet({ forcedTargetStatus: 'shipped_to_costumer' });
            return;
        }

        setUpdatingStatus(true);
        setMenuOpen(false);
        setConfirmCancel(false);
        try {
            const res = await updateOrderStatus(order.id, targetStatus);
            if (!res.success) {
                toast.error(res.error || 'No se pudo actualizar el estado');
                return;
            }
            toast.success(`Estado actualizado a ${getStatusLabel(targetStatus)} · Correo enviado`);
            onOrderUpdated();
        } catch (err) {
            console.error(err);
            toast.error('Error inesperado al cambiar estado');
        } finally {
            setUpdatingStatus(false);
        }
    };

    const financialStatusText = (() => {
        if (overpaidAmount > 0.01) {
            return {
                text: `Saldo a favor L ${overpaidAmount.toLocaleString('es-HN')}`,
                color: 'text-sky-400',
            };
        }
        if (isFullyPaid) {
            return { text: '100% Saldado', color: 'text-emerald-400' };
        }
        if (verifiedPaidSum > 0) {
            return {
                text: `Saldo L ${remainingBalance.toLocaleString('es-HN')}`,
                color: 'text-amber-300',
            };
        }
        return {
            text: `Sin pagos · L ${remainingBalance.toLocaleString('es-HN')}`,
            color: 'text-neutral-400',
        };
    })();

    return (
        <header className="relative z-30 space-y-3">
            {/* Breadcrumb limpio sin cajas */}
            <div className="flex items-center justify-between gap-2 text-xs">
                <Link
                    href="/admin/orders"
                    className="inline-flex items-center gap-1.5 font-semibold text-neutral-400 hover:text-white active:scale-[0.98] transition-all py-1"
                >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Pedidos</span>
                </Link>
                <span className="text-[11px] font-mono text-neutral-500" suppressHydrationWarning>
                    {formatDate(order.created_at, true, HONDURAS_TIMEZONE)}
                </span>
            </div>

            {/* Hero Header Homologado (AGENTS.md) */}
            <div className="p-4 sm:p-5 md:p-6 rounded-2xl sm:rounded-3xl bg-[#0a0c10]/80 backdrop-blur-xl border border-white/[0.08] relative before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent space-y-5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    {/* Identidad + 1 solo badge de estado + texto financiero limpio */}
                    <div className="flex items-start gap-3 min-w-0">
                        <div className="p-2 rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0 mt-0.5">
                            <Package className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h1 className="text-xl sm:text-2xl md:text-3xl font-black font-mono text-white tracking-tight">
                                    #{shortId}
                                </h1>
                                <CopyButton text={order.id} label="Copiar" />
                            </div>

                            <div className="flex items-center gap-2 flex-wrap mt-2 text-xs">
                                <OrderStatusBadge status={order.status} />
                                {!cancelled && (
                                    <>
                                        <span className="text-white/20">·</span>
                                        <span className={`font-bold font-mono ${financialStatusText.color}`}>
                                            {financialStatusText.text}
                                        </span>
                                    </>
                                )}
                                <span className="text-white/20">·</span>
                                <span className="text-neutral-300 font-medium truncate">
                                    {order.customer_name}
                                </span>
                                {(order.sales_channel && order.sales_channel !== 'web') && (
                                    <>
                                        <span className="text-white/20">·</span>
                                        <span className="text-neutral-400">
                                            {getSalesChannelLabel(order.sales_channel)}
                                            {isImmediate ? ' · Entrega inmediata' : ''}
                                        </span>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Jerarquía estricta de acciones: 1 CTA principal + secundarias calmas */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                        {/* Acción Principal Única */}
                        {nextStep && !cancelled && (
                            <button
                                type="button"
                                disabled={updatingStatus}
                                onClick={() => executeStatusTransition(nextStep.key)}
                                className="bg-white text-black font-extrabold hover:bg-neutral-200 active:scale-[0.98] rounded-xl px-4 py-2.5 text-xs sm:text-sm transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
                            >
                                {updatingStatus ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    <ArrowRight className="w-4 h-4" />
                                )}
                                <span className="truncate">Avanzar: {nextStep.label}</span>
                            </button>
                        )}

                        {/* Acciones Secundarias y Terciarias agrupadas */}
                        <div className="flex items-center gap-1.5">
                            {!cancelled && (
                                <button
                                    type="button"
                                    onClick={() => onOpenPaymentSheet()}
                                    className="flex-1 sm:flex-initial bg-white/[0.06] hover:bg-white/[0.12] active:scale-[0.98] text-neutral-100 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-1.5"
                                >
                                    <CreditCard className="w-4 h-4 text-neutral-400 shrink-0" />
                                    <span>{remainingBalance > 0.01 ? 'Registrar pago' : '+ Abono'}</span>
                                </button>
                            )}

                            {order.customer_phone && (
                                <a
                                    href={whatsappUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-emerald-400 hover:bg-emerald-500/15 active:scale-[0.98] rounded-xl p-2.5 transition-all flex items-center justify-center"
                                    title="Contactar por WhatsApp"
                                    aria-label="Contactar por WhatsApp"
                                >
                                    <MessageCircle className="w-4 h-4" />
                                </a>
                            )}

                            <div className="relative" ref={menuRef}>
                                <button
                                    type="button"
                                    disabled={updatingStatus}
                                    onClick={() => {
                                        setMenuOpen((v) => !v);
                                        setConfirmCancel(false);
                                    }}
                                    className="text-neutral-400 hover:text-white hover:bg-white/[0.08] active:scale-[0.98] rounded-xl p-2.5 transition-all"
                                    title="Cambiar estado manualmente"
                                    aria-label="Más opciones de estado"
                                >
                                    <MoreHorizontal className="w-4 h-4" />
                                </button>

                                {menuOpen && (
                                    <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-[#0e1117] border border-white/[0.12] shadow-2xl p-2 z-40">
                                        <p className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                                            Cambiar estado manualmente
                                        </p>
                                        <div className="space-y-0.5 max-h-64 overflow-y-auto">
                                            {lifecycleSteps.map((step, idx) => {
                                                const isCurrent = step.key === normalized;
                                                const isSecondPaymentExemptJump =
                                                    isFullyPaid &&
                                                    normalized === 'ready_for_delivery' &&
                                                    step.key === 'shipped_to_costumer';

                                                const isBlocked =
                                                    !cancelled &&
                                                    currentStepIdx !== -1 &&
                                                    idx > currentStepIdx + 1 &&
                                                    !isSecondPaymentExemptJump;

                                                const isExemptedLabel =
                                                    step.key === 'pending_second_payment' && isFullyPaid;

                                                return (
                                                    <button
                                                        key={step.key}
                                                        type="button"
                                                        disabled={isCurrent || isBlocked || updatingStatus}
                                                        onClick={() => executeStatusTransition(step.key)}
                                                        className={`w-full text-left px-2.5 py-2 rounded-xl text-xs flex items-center justify-between gap-2 transition-colors ${
                                                            isCurrent
                                                                ? 'bg-white/10 text-white font-bold'
                                                                : isBlocked
                                                                    ? 'text-neutral-600 cursor-not-allowed'
                                                                    : 'text-neutral-300 hover:bg-white/[0.06] hover:text-white'
                                                        }`}
                                                    >
                                                        <span className="truncate">
                                                            {idx + 1}. {step.label}
                                                            {isExemptedLabel && ' (Eximido)'}
                                                        </span>
                                                        {isCurrent && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                                                    </button>
                                                );
                                            })}
                                        </div>

                                        {!cancelled && (
                                            <div className="mt-2 pt-2 border-t border-white/[0.06]">
                                                {!confirmCancel ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => setConfirmCancel(true)}
                                                        className="w-full text-left px-2.5 py-2 rounded-xl text-xs font-bold text-rose-400 hover:bg-rose-500/10 flex items-center gap-2 transition-colors"
                                                    >
                                                        <Ban className="w-3.5 h-3.5" />
                                                        Cancelar pedido
                                                    </button>
                                                ) : (
                                                    <div className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/20 space-y-2">
                                                        <p className="text-[11px] text-rose-300 flex items-center gap-1.5 font-semibold">
                                                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                                            ¿Confirmas cancelar? Se notificará por correo.
                                                        </p>
                                                        <div className="flex gap-1.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => setConfirmCancel(false)}
                                                                className="flex-1 py-1.5 rounded-lg bg-white/5 text-[11px] font-bold text-neutral-300 hover:bg-white/10"
                                                            >
                                                                No
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => executeStatusTransition('Cancelled')}
                                                                className="flex-1 py-1.5 rounded-lg bg-rose-600 text-[11px] font-extrabold text-white hover:bg-rose-500"
                                                            >
                                                                Sí, cancelar
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Stepper Visual minimalista */}
                {cancelled ? (
                    <div className="flex items-center gap-2 pt-3 border-t border-white/[0.06] text-xs text-rose-400">
                        <XCircle className="w-4 h-4 shrink-0" />
                        <span>Pedido cancelado · No se contabiliza en ventas activas.</span>
                    </div>
                ) : (
                    <div className="pt-3.5 border-t border-white/[0.06]">
                        {/* Móvil: barra limpia de progreso */}
                        <div className="md:hidden space-y-2">
                            <div className="flex items-center justify-between text-[11px]">
                                <span className="font-bold text-white">
                                    Paso {Math.max(1, currentStepIdx + 1)} de {lifecycleSteps.length}{' '}
                                    <span className="text-neutral-400 font-normal">· {getStatusLabel(order.status)}</span>
                                </span>
                                {!isImmediate && isFullyPaid && currentStepIdx < 6 && (
                                    <span className="text-[10px] font-semibold text-emerald-400">
                                        2do pago eximido
                                    </span>
                                )}
                            </div>
                            <div
                                className={`grid gap-1 ${isImmediate ? 'grid-cols-3' : 'grid-cols-8'}`}
                            >
                                {lifecycleSteps.map((step, idx) => {
                                    const isDone = idx < currentStepIdx;
                                    const isCurrent = idx === currentStepIdx;
                                    const isSkipped = step.key === 'pending_second_payment' && isFullyPaid;
                                    return (
                                        <div
                                            key={step.key}
                                            className={`h-1 rounded-full transition-all ${
                                                isCurrent
                                                    ? 'bg-primary'
                                                    : isDone
                                                        ? 'bg-emerald-400/80'
                                                        : isSkipped
                                                            ? 'bg-emerald-500/30'
                                                            : 'bg-white/[0.08]'
                                            }`}
                                        />
                                    );
                                })}
                            </div>
                        </div>

                        {/* Desktop: línea de progreso limpia */}
                        <div className={`hidden md:grid gap-1 ${isImmediate ? 'grid-cols-3' : 'grid-cols-8'}`}>
                            {lifecycleSteps.map((step, idx) => {
                                const isDone = idx < currentStepIdx;
                                const isCurrent = idx === currentStepIdx;
                                const isExempt = !isImmediate && step.key === 'pending_second_payment' && isFullyPaid;

                                return (
                                    <div key={step.key} className="flex flex-col items-center text-center gap-1.5">
                                        <div className="w-full flex items-center">
                                            <div
                                                className={`h-px flex-1 ${
                                                    idx === 0
                                                        ? 'bg-transparent'
                                                        : idx <= currentStepIdx
                                                            ? 'bg-emerald-500/60'
                                                            : 'bg-white/[0.08]'
                                                }`}
                                            />
                                            <div
                                                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold transition-all shrink-0 ${
                                                    isCurrent
                                                        ? 'bg-primary text-white shadow-[0_0_10px_rgba(229,9,20,0.45)]'
                                                        : isDone
                                                            ? 'bg-emerald-500/20 text-emerald-400'
                                                            : isExempt
                                                                ? 'text-emerald-400/60'
                                                                : 'bg-white/[0.05] text-neutral-500'
                                                }`}
                                            >
                                                {isDone || isExempt ? <Check className="w-3 h-3" /> : idx + 1}
                                            </div>
                                            <div
                                                className={`h-px flex-1 ${
                                                    idx === lifecycleSteps.length - 1
                                                        ? 'bg-transparent'
                                                        : idx < currentStepIdx
                                                            ? 'bg-emerald-500/60'
                                                            : 'bg-white/[0.08]'
                                                }`}
                                            />
                                        </div>
                                        <span
                                            className={`text-[10px] leading-tight truncate max-w-full px-0.5 ${
                                                isCurrent
                                                    ? 'text-white font-bold'
                                                    : isDone
                                                        ? 'text-neutral-300 font-medium'
                                                        : isExempt
                                                            ? 'text-emerald-400/65 line-through'
                                                            : 'text-neutral-500'
                                            }`}
                                            title={isExempt ? 'Eximido (100% saldado)' : step.label}
                                        >
                                            {step.shortLabel}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </header>
    );
}
