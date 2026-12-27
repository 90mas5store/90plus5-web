'use client';

import { ChevronRight } from 'lucide-react';
import { buttonClass } from '@/lib/ui/button';
import { useOrderPolicy } from '@/context/OrderPolicyContext';
import { formatPrice } from '@/lib/products/price';

interface MobileCheckoutBarProps {
    chargeAmount: number;
    isFullPayment: boolean;
    isCard: boolean;
    isSubmitting: boolean;
    /** Datos, método y términos completos. */
    isReady: boolean;
    onSubmit: (e: React.FormEvent) => void;
}

/** Barra de confirmación en móvil. Solo aparece en el paso de pago: antes, cada paso tiene su "Continuar". */
export default function MobileCheckoutBar({
    chargeAmount,
    isFullPayment,
    isCard,
    isSubmitting,
    isReady,
    onSubmit,
}: MobileCheckoutBarProps) {
    const policy = useOrderPolicy();

    const buttonLabel = isSubmitting
        ? isCard ? 'Conectando…' : 'Procesando…'
        : isCard ? 'Pagar con tarjeta' : 'Confirmar pedido';

    return (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#07080a]/95 backdrop-blur-2xl border-t border-white/10 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
            <div className="flex items-center gap-4">
                <div className="shrink-0">
                    <p className="text-[11px] text-zinc-300">
                        Hoy pagás{isFullPayment ? ' el total' : ` (${policy.depositPercent}%)`}
                    </p>
                    <p className="text-lg font-black tabular-nums text-white leading-tight">L {formatPrice(chargeAmount)}</p>
                </div>
                {/* Siempre se puede tocar (salvo enviando): lleva al dato que falta */}
                <button
                    type="button"
                    onClick={onSubmit}
                    disabled={isSubmitting}
                    className={buttonClass(isReady ? 'primary' : 'secondary', 'md', 'flex-1')}
                >
                    <span>{buttonLabel}</span>
                    <ChevronRight className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                </button>
            </div>
        </div>
    );
}
