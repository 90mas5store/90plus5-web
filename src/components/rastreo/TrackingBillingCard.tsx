"use client";

import Link from "next/link";
import { CheckCircle2, CreditCard, MessageCircle } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { BUSINESS_LOGIC } from "@/lib/constants";
import type { TrackingBilling } from "./TrackingTypes";

interface TrackingBillingCardProps {
    billing: TrackingBilling;
    orderId: string;
    heroHasPaymentCta?: boolean;
}

export default function TrackingBillingCard({
    billing,
    orderId,
    heroHasPaymentCta = false,
}: TrackingBillingCardProps) {
    const total = Number(billing.total) || 0;
    const paid = Number(billing.deposit_paid) || 0;
    const remaining = Math.max(0, Number(billing.remaining) || 0);
    const hasRemaining = remaining > 0.01;
    const paidPct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;

    const whatsappNumber = BUSINESS_LOGIC.CONTACT.WHATSAPP_NUMBER;
    const shortId = orderId.slice(0, 8).toUpperCase();
    const whatsappMsg = hasRemaining
        ? `Hola 90+5 Store, consulto sobre el saldo pendiente (${formatCurrency(remaining)}) de mi pedido #${shortId}.`
        : `Hola 90+5 Store, tengo una consulta sobre mi pedido #${shortId}.`;
    const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappMsg)}`;

    return (
        <section className="rounded-2xl sm:rounded-3xl bg-[#0a0c10]/85 border border-white/[0.08] p-5 sm:p-6 backdrop-blur-xl relative overflow-hidden">
            {/* Specular hairline superior */}
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />

            {/* Header tipográfico limpio (sin icono en caja ni píldora pesada) */}
            <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-white/[0.06]">
                <h3 className="text-sm sm:text-base font-extrabold text-white tracking-tight">
                    Estado de Cuenta
                </h3>
                <span
                    className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                        hasRemaining ? "text-amber-300" : "text-emerald-400"
                    }`}
                >
                    <span
                        className={`w-1.5 h-1.5 rounded-full ${
                            hasRemaining ? "bg-amber-400" : "bg-emerald-400"
                        }`}
                    />
                    {hasRemaining ? "Saldo pendiente" : "100% Saldado"}
                </span>
            </div>

            {/* Desglose financiero limpio en el flujo natural (sin caja anidada) */}
            <div className="py-4 space-y-2.5 text-xs sm:text-sm">
                <div className="flex items-center justify-between text-white/55">
                    <span>Total del pedido</span>
                    <span className="font-mono font-semibold text-white">
                        {formatCurrency(total)}
                    </span>
                </div>

                <div className="flex items-center justify-between text-white/60">
                    <span className="inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>Total pagado ({paidPct}%)</span>
                    </span>
                    <span className="font-mono font-semibold text-emerald-400">
                        {formatCurrency(paid)}
                    </span>
                </div>

                {/* Barra sutil de progreso */}
                <div className="pt-1 pb-1">
                    <div className="h-1 w-full rounded-full bg-white/[0.06] overflow-hidden">
                        <div
                            style={{ width: `${paidPct}%` }}
                            className={`h-full rounded-full transition-all duration-500 ${
                                hasRemaining ? "bg-amber-400" : "bg-emerald-400"
                            }`}
                        />
                    </div>
                </div>

                <div className="pt-2.5 border-t border-white/[0.06] flex items-baseline justify-between">
                    <span className="font-bold text-white">Saldo por liquidar</span>
                    <span
                        className={`font-mono text-lg sm:text-xl font-black tracking-tight ${
                            hasRemaining ? "text-white" : "text-emerald-400"
                        }`}
                    >
                        {hasRemaining ? formatCurrency(remaining) : "L 0"}
                    </span>
                </div>
            </div>

            {/* Nota + Jerarquía estricta: 1 CTA principal, 1 enlace secundario discreto */}
            <div className="pt-4 border-t border-white/[0.06] space-y-3">
                <p className="text-xs text-white/55 leading-relaxed">
                    {hasRemaining
                        ? "Puedes abonar o saldar en cualquier momento —incluso en tránsito— para agilizar el despacho al llegar."
                        : "Tu pedido está totalmente saldado y saldrá directo hacia ti sin cobros adicionales."}
                </p>

                {hasRemaining ? (
                    <div className="space-y-2">
                        {/* CTA principal aquí solo si el Hero no muestra ya el CTA dominante */}
                        <Link
                            href={`/pagar/${orderId}`}
                            className={`w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs sm:text-sm transition-all active:scale-[0.98] ${
                                heroHasPaymentCta
                                    ? "bg-white/[0.06] hover:bg-white/[0.12] text-white font-bold"
                                    : "bg-white hover:bg-neutral-200 text-black font-extrabold"
                            }`}
                        >
                            <CreditCard className="w-4 h-4" />
                            <span>Pagar o abonar saldo</span>
                        </Link>

                        {/* Acción Secundaria silenciosa (cero competencia visual) */}
                        <a
                            href={whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-white/55 hover:text-emerald-400 transition-colors"
                        >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>¿Dudas con tu saldo? Escribir por WhatsApp</span>
                        </a>
                    </div>
                ) : (
                    <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-white/85 hover:text-white font-semibold text-xs transition-all active:scale-[0.98]"
                    >
                        <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Escribir por WhatsApp</span>
                    </a>
                )}
            </div>
        </section>
    );
}
