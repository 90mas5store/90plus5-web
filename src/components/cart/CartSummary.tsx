"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useOrderPolicy } from "@/context/OrderPolicyContext";
import { useArrivalWindow } from "@/hooks/useArrivalWindow";
import { buildCartHelpMessage } from "@/lib/cart/cartItem";
import { calcDeposit, formatFreeZones, formatLeadTime } from "@/lib/config/orderPolicy";
import { formatPrice } from "@/lib/products/price";
import { buttonClass } from "@/lib/ui/button";
import { getWhatsappLink } from "@/lib/whatsapp";
import EmailCart from "./EmailCart";

/** Qué paga hoy, cuánto cuesta el envío y cuándo llega, antes de pasar a los datos. */
export default function CartSummary() {
    const { items, total, closeCart, clearCart } = useCart();
    const policy = useOrderPolicy();
    const arrival = useArrivalWindow();
    const freeZones = formatFreeZones(policy);

    return (
        <div className="px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] bg-black/40 border-t border-white/[0.08]">
            <dl className="space-y-2 text-xs text-neutral-300">
                <div className="flex justify-between gap-4">
                    <dt>Subtotal</dt>
                    <dd className="font-bold text-white tabular-nums">L {formatPrice(total)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                    <dt className="shrink-0">Envío</dt>
                    <dd className="text-right">
                        {policy.shippingCost === 0 ? (
                            <span className="font-bold text-white">Gratis</span>
                        ) : (
                            <>
                                <span className="font-bold text-white tabular-nums">L {formatPrice(policy.shippingCost)}</span>
                                {freeZones && <span className="block text-xs text-neutral-400">Gratis en {freeZones}</span>}
                            </>
                        )}
                    </dd>
                </div>
                <div className="flex justify-between gap-4">
                    <dt>Llega</dt>
                    <dd className="font-bold text-white">{arrival ?? `en ${formatLeadTime(policy)}`}</dd>
                </div>
                <div className="flex justify-between items-baseline gap-4 pt-3 border-t border-white/[0.08]">
                    <dt>
                        <span className="block text-sm font-bold text-white">Hoy pagás</span>
                        <span className="block text-xs text-neutral-400">{policy.depositPercent}% de anticipo, sin envío</span>
                    </dt>
                    <dd className="text-2xl font-black text-white tabular-nums">L {formatPrice(calcDeposit(total, policy))}</dd>
                </div>
            </dl>

            <Link href="/checkout" onClick={closeCart} className={buttonClass("primary", "md", "w-full mt-4")}>
                <span>Continuar</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>

            <EmailCart />

            <div className="mt-2 flex items-center justify-between text-xs text-neutral-400">
                <a href={getWhatsappLink({ message: buildCartHelpMessage(items) })} target="_blank" rel="noopener noreferrer" className="py-2 hover:text-white transition-colors">
                    ¿Dudas? Escribinos por WhatsApp
                </a>
                <button type="button" onClick={clearCart} className="py-2 hover:text-white transition-colors">
                    Vaciar
                </button>
            </div>
        </div>
    );
}
