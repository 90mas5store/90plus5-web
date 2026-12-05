"use client";

import { useState } from "react";
import Link from "next/link";
import {
    Package,
    Copy,
    Check,
    CheckCircle2,
    Plane,
    Clock,
    ShieldCheck,
    Trophy,
    Sparkles,
    CreditCard,
    ArrowRight,
} from "lucide-react";
import { formatDate, formatCurrency } from "@/lib/utils";
import type { TrackingOrder } from "./TrackingTypes";

interface TrackingHeroStatusProps {
    order: TrackingOrder;
}

function StatusHeroIcon({ isCancelled, progress }: { isCancelled: boolean; progress: number }) {
    const className = "w-5 h-5 sm:w-6 sm:h-6";
    if (isCancelled) return <Clock className={className} />;
    if (progress >= 100) return <Trophy className={className} />;
    if (progress >= 87) return <Package className={className} />;
    if (progress >= 50) return <Plane className={className} />;
    if (progress >= 37) return <Sparkles className={className} />;
    if (progress >= 25) return <ShieldCheck className={className} />;
    return <Package className={className} />;
}

export default function TrackingHeroStatus({ order }: TrackingHeroStatusProps) {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        if (!order.id) return;
        navigator.clipboard.writeText(order.id);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const isCancelled = order.status.code?.toLowerCase().includes("cancel");
    const progress = Math.min(100, Math.max(0, order.status.progress || 0));
    const total = Number(order.billing?.total ?? 0);
    const paid = Number(order.billing?.deposit_paid ?? 0);
    const remaining = Math.max(0, order.billing?.remaining ?? 0);
    const isFullyPaid = remaining <= 0.01 && total > 0;

    const statusCode = (order.status.code || "").toLowerCase();
    const isFirstPaymentDue = !isCancelled && statusCode === "pending_payment_50" && remaining > 0.01;
    const isSecondPaymentDue =
        !isCancelled &&
        (statusCode === "pending_second_payment" || statusCode === "ready_for_delivery") &&
        remaining > 0.01;
    const isPaymentDue = isFirstPaymentDue || isSecondPaymentDue;
    const suggestedDeposit = Math.min(remaining, Math.round((total / 2) * 100) / 100);

    const phases = [
        { name: "Confirmado", minProgress: 12, icon: ShieldCheck },
        { name: "Fábrica", minProgress: 37, icon: Sparkles },
        { name: "Tránsito", minProgress: 50, icon: Plane },
        { name: "Entrega", minProgress: 87, icon: Trophy },
    ];

    return (
        <section className="relative rounded-2xl sm:rounded-3xl bg-[#0a0c10]/90 border border-white/[0.08] p-5 sm:p-7 overflow-hidden shadow-[0_18px_45px_rgba(0,0,0,0.5)]">
            {/* Specular hairline superior */}
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />

            <div className="relative z-10 space-y-5">
                {/* Fila 1: Identidad tipográfica limpia (cero píldoras) */}
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 pb-4 border-b border-white/[0.06] text-xs">
                    <div className="flex items-center gap-2 min-w-0 flex-wrap">
                        <button
                            type="button"
                            onClick={handleCopy}
                            className="inline-flex items-center gap-1.5 font-mono font-extrabold text-white hover:text-primary active:scale-95 transition-colors"
                            title="Copiar ID de pedido"
                        >
                            <span>#{order.id.slice(0, 8).toUpperCase()}</span>
                            {copied ? (
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                                <Copy className="w-3 h-3 text-white/35" />
                            )}
                        </button>

                        {order.customer_name && (
                            <>
                                <span className="text-white/20">·</span>
                                <span className="text-white/75 font-medium truncate max-w-[180px] sm:max-w-none">
                                    {order.customer_name}
                                </span>
                            </>
                        )}
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-white/50 flex-wrap">
                        {order.location && <span className="text-white/65">{order.location}</span>}
                        {order.location && <span className="text-white/20">·</span>}
                        <span>{formatDate(order.date, false)}</span>
                    </div>
                </div>

                {/* Fila 2: Estado Protagonista + Porcentaje */}
                <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                            <StatusHeroIcon isCancelled={isCancelled} progress={progress} />
                        </div>

                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 text-[11px] font-semibold mb-1 flex-wrap">
                                <span className="inline-flex items-center gap-1.5 uppercase tracking-wider text-primary font-bold">
                                    <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                                    {isCancelled ? "Cancelado" : "En curso"}
                                </span>

                                {!isCancelled && (
                                    <>
                                        <span className="text-white/20">·</span>
                                        <span className={isFullyPaid ? "text-emerald-400" : "text-amber-300"}>
                                            {isFullyPaid ? "100% Saldado" : `Saldo ${formatCurrency(remaining)}`}
                                        </span>
                                    </>
                                )}
                            </div>

                            <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-white tracking-tight leading-tight">
                                {order.status.label.replace(/^\d+\.\s*/, "")}
                            </h2>

                            <p className="text-white/60 text-xs sm:text-sm mt-1.5 leading-relaxed max-w-xl">
                                {order.status.desc}
                            </p>
                        </div>
                    </div>

                    {!isCancelled && (
                        <div className="text-right shrink-0">
                            <span className="text-2xl sm:text-4xl font-black tracking-tight text-white font-mono leading-none">
                                {progress}%
                            </span>
                            <span className="block text-[10px] font-semibold text-white/40 uppercase tracking-wider mt-1">
                                Avance
                            </span>
                        </div>
                    )}
                </div>

                {/* Bloque de acción inmediata cuando corresponde 1er o 2do pago */}
                {isPaymentDue && (
                    <div className="pt-4 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                        <div className="min-w-0 space-y-0.5">
                            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                                {isFirstPaymentDue ? "Acción requerida · Primer pago" : "Acción requerida · Segundo pago"}
                            </p>
                            <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                                {isFirstPaymentDue
                                    ? paid <= 0.01 && suggestedDeposit < remaining - 1
                                        ? `Completa tu anticipo (${formatCurrency(suggestedDeposit)}) o paga el total con tarjeta o transferencia para iniciar tu pedido.`
                                        : `Completa tu saldo pendiente (${formatCurrency(remaining)}) con tarjeta o transferencia para iniciar tu pedido.`
                                    : `Tu pedido ya está listo. Liquida tu saldo (${formatCurrency(remaining)}) con tarjeta o transferencia para despacharlo.`}
                            </p>
                        </div>

                        <Link
                            href={`/pagar/${order.id}`}
                            className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-neutral-200 text-black font-extrabold text-xs sm:text-sm transition-all active:scale-[0.98] shadow-sm"
                        >
                            <CreditCard className="w-4 h-4" />
                            <span>Realizar pago</span>
                            <ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>
                )}

                {/* Fila 3: Barra limpia + 4 hitos sin cajas anidadas */}
                {!isCancelled && (
                    <div className="pt-4 border-t border-white/[0.06] space-y-4">
                        <div className="h-1.5 w-full bg-white/[0.07] rounded-full overflow-hidden">
                            <div
                                className="h-full bg-gradient-to-r from-primary via-primary to-rose-400 rounded-full transition-all duration-700 ease-out"
                                style={{ width: `${progress}%` }}
                            />
                        </div>

                        <div className="grid grid-cols-4 gap-2">
                            {phases.map((ph, idx) => {
                                const isPassed = progress >= ph.minProgress;
                                const isCurrent =
                                    progress >= ph.minProgress &&
                                    (idx === phases.length - 1 || progress < phases[idx + 1].minProgress);
                                const PhIcon = ph.icon;

                                return (
                                    <div key={idx} className="flex flex-col items-center text-center gap-1.5">
                                        <div
                                            className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${
                                                isCurrent
                                                    ? "bg-primary text-white shadow-[0_0_12px_rgba(229,9,20,0.45)]"
                                                    : isPassed
                                                        ? "text-emerald-400"
                                                        : "text-white/25"
                                            }`}
                                        >
                                            {isPassed && !isCurrent ? (
                                                <CheckCircle2 className="w-4 h-4" />
                                            ) : (
                                                <PhIcon className="w-3.5 h-3.5" />
                                            )}
                                        </div>
                                        <span
                                            className={`text-[10px] sm:text-xs leading-tight truncate max-w-full ${
                                                isCurrent
                                                    ? "text-white font-extrabold"
                                                    : isPassed
                                                        ? "text-white/75 font-semibold"
                                                        : "text-white/35 font-medium"
                                            }`}
                                        >
                                            {ph.name}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}
