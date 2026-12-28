'use client';

import Image from 'next/image';
import {
    ChevronRight,
    Lock,
    Truck,
} from 'lucide-react';
import { CartItem } from '@/context/CartContext';
import { DiscountState } from '@/types/checkout';
import { balancePercent, quoteOrder } from '@/lib/config/orderPolicy';
import { PaymentMethodConfig } from '@/lib/config/banks';
import { describeCartItem, formatCartSize } from '@/lib/cart/cartItem';
import TermsCheckbox from './TermsCheckbox';
import { buttonClass } from '@/lib/ui/button';
import { useOrderPolicy } from '@/context/OrderPolicyContext';

interface OrderSummarySidebarProps {
    items: CartItem[];
    total: number;
    shippingCost: number;
    discountState: DiscountState | null;
    /** Campo de cupón compartido con el resumen móvil. */
    couponField: React.ReactNode;
    /** Ya se está eligiendo el pago: se muestran términos y confirmación. */
    isPaymentStep: boolean;
    metodoPago: string;
    aceptoTerminos: boolean;
    setAceptoTerminos: (val: boolean) => void;
    isSubmitting: boolean;
    handleSubmit: (e: React.FormEvent) => void;
    paymentType?: 'deposit' | 'full';
    paymentMethods?: PaymentMethodConfig[];
}

export default function OrderSummarySidebar({
    items,
    total,
    shippingCost,
    discountState,
    couponField,
    isPaymentStep,
    metodoPago,
    aceptoTerminos,
    setAceptoTerminos,
    isSubmitting,
    handleSubmit,
    paymentType = 'deposit',
    paymentMethods,
}: OrderSummarySidebarProps) {
    const policy = useOrderPolicy();
    const selectedMethod = paymentMethods?.find((m) => (m.code || m.id) === metodoPago);
    const isCard = metodoPago === 'tarjeta' || selectedMethod?.type === 'tarjeta';

    const discountAmount = discountState?.amount ?? 0;
    const { total: orderTotal, deposit: anticipo } = quoteOrder({ subtotal: total, discount: discountAmount, shipping: shippingCost }, policy);
    const chargeAmount = isCard && paymentType === 'full' ? orderTotal : anticipo;

    return (
        <div className="relative space-y-4">
            <section className="bg-[#0a0c10]/80 backdrop-blur-xl border border-white/[0.08] p-5 sm:p-6 rounded-2xl sm:rounded-3xl relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent">
                {/* Header */}
                <div className="flex items-center justify-between pb-4 border-b border-white/[0.06]">
                    <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-white">
                        Tu pedido
                    </h2>
                </div>

                {/* Items */}
                <div className="py-4 space-y-4 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                    {items.map((item, idx) => {
                        return (
                            <div key={idx} className="flex gap-3.5 items-start">
                                <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-white/5 border border-white/10 shrink-0">
                                    <Image
                                        src={item.imagen}
                                        alt={item.equipo}
                                        fill
                                        sizes="56px"
                                        className="object-cover"
                                    />
                                </div>
                                <div className="flex-1 min-w-0 pr-2">
                                    <h3 className="text-sm font-bold text-white leading-snug">
                                        {item.equipo}
                                    </h3>
                                    <p className="text-xs text-zinc-300 mt-0.5 leading-relaxed">
                                        {item.modelo}
                                    </p>
                                    <p className="text-xs text-zinc-400 mt-1">
                                        {[`Talla ${formatCartSize(item)}`, ...describeCartItem(item), `x${item.cantidad}`].join(' · ')}
                                    </p>
                                </div>
                                <div className="text-right shrink-0 pt-0.5">
                                    <span className="text-sm font-mono font-bold text-white block">
                                        L {(item.precio * item.cantidad).toLocaleString('es-HN', {
                                            minimumFractionDigits: 2,
                                            maximumFractionDigits: 2,
                                        })}
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Código de Descuento */}
                <div className="py-2.5 border-t border-white/10">{couponField}</div>

                {/* Totales */}
                <div className="py-3.5 border-t border-white/10 space-y-2.5 text-xs">
                    <div className="flex justify-between text-zinc-300 text-sm">
                        <span>Subtotal</span>
                        <span className="font-mono text-white">
                            L {total.toLocaleString('es-HN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                    </div>

                    {discountState && (
                        <div className="flex justify-between text-emerald-400 text-sm">
                            <span>Descuento</span>
                            <span className="font-mono">
                                -L {discountAmount.toLocaleString('es-HN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                        </div>
                    )}

                    <div className="flex justify-between text-zinc-300 text-sm">
                        <span>Envío</span>
                        {shippingCost === 0 ? (
                            <span className="text-emerald-400 font-bold">Gratis</span>
                        ) : (
                            <span className="font-mono text-white">
                                L {shippingCost.toFixed(2)}
                            </span>
                        )}
                    </div>

                    <div className="flex justify-between items-baseline pt-3 border-t border-white/10 text-zinc-200">
                        <span className="text-sm font-medium">Total del Pedido</span>
                        <span className="text-base font-mono font-bold text-white">
                            L {orderTotal.toLocaleString('es-HN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                    </div>

                    {/* Monto a pagar hoy (sin caja anidada con borde) */}
                    <div className="pt-3 border-t border-white/[0.06] flex items-baseline justify-between gap-2">
                        <div>
                            <span className="text-xs sm:text-sm font-bold text-white block">
                                {isCard && paymentType === 'full' ? 'Total a pagar hoy' : `Anticipo hoy (${policy.depositPercent}%)`}
                            </span>
                            <span className="text-xs text-zinc-400">
                                {isCard && paymentType === 'full' ? 'Liquidación completa' : `Sin envío. El ${balancePercent(policy)}% restante${shippingCost > 0 ? ' y el envío, antes de la entrega' : ', antes de la entrega'}`}
                            </span>
                        </div>
                        <span className="text-xl font-black font-mono text-white shrink-0">
                            L {chargeAmount.toLocaleString('es-HN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                    </div>
                </div>

                {/* Términos y confirmación: solo cuando ya se elige el pago */}
                {isPaymentStep ? (
                    <div className="py-3.5 border-t border-white/[0.06] space-y-3.5">
                        <TermsCheckbox checked={aceptoTerminos} onChange={setAceptoTerminos} />
                        <button
                            type="button"
                            onClick={handleSubmit}
                            disabled={isSubmitting || !metodoPago || !aceptoTerminos}
                            className={buttonClass('primary', 'md', 'w-full')}
                        >
                            <span>
                                {isSubmitting ? 'Procesando…' : isCard ? 'Pagar con tarjeta' : 'Confirmar pedido'}
                            </span>
                            <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                        </button>
                    </div>
                ) : (
                    <p className="py-3.5 border-t border-white/[0.06] text-xs text-zinc-300">
                        Completá tus datos y elegí cómo pagar para confirmar el pedido.
                    </p>
                )}

                {/* Badges de Seguridad */}
                <div className="pt-3.5 border-t border-white/[0.06] flex items-center justify-between text-xs text-zinc-400">
                    <span className="flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-emerald-400" /> Compra protegida
                    </span>
                    <span className="flex items-center gap-1.5">
                        <Truck className="w-3.5 h-3.5 text-zinc-400" /> Envíos a todo Honduras
                    </span>
                </div>
            </section>
        </div>
    );
}
