'use client';

import { useState, useRef } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from '@/lib/motion';
import {
    CreditCard,
    Building2,
    ExternalLink,
    DollarSign,
    Lock,
    Copy,
    Check,
    CheckCircle2,
} from 'lucide-react';
import { PaymentMethodConfig, BankAccountRecord } from '@/lib/config/banks';
import { fillPolicyVariables } from '@/lib/config/orderPolicy';
import { NO_BANK_ACCOUNTS_MESSAGE } from '@/lib/config/paymentCopy';
import PaymentTypeSelector from './PaymentTypeSelector';
import N1coCardForm, {
    type N1coCardFormData,
    type N1coCardFormErrors,
} from './N1coCardForm';
import { CardBrandLogos } from './CardBrandLogos';
import { buttonClass } from '@/lib/ui/button';
import { useOrderPolicy } from '@/context/OrderPolicyContext';

interface PaymentMethodSectionProps {
    metodoPago: string;
    setMetodoPago: (value: string) => void;
    paymentMethods: PaymentMethodConfig[];
    /** Ya respondió el admin (aunque no haya métodos). */
    paymentsLoaded: boolean;
    bankAccounts: BankAccountRecord[];
    paymentType?: 'deposit' | 'full';
    setPaymentType?: (type: 'deposit' | 'full') => void;
    depositAmount?: number;
    fullAmount?: number;
    cardData?: N1coCardFormData;
    onCardChange?: (next: N1coCardFormData) => void;
    cardErrors?: N1coCardFormErrors;
    isSubmitting?: boolean;
    aceptoTerminos?: boolean;
    setAceptoTerminos?: (val: boolean) => void;
    isOpen: boolean;
    onToggle: () => void;
}

export default function PaymentMethodSection({
    metodoPago,
    setMetodoPago,
    paymentMethods,
    paymentsLoaded,
    bankAccounts,
    paymentType = 'deposit',
    setPaymentType,
    depositAmount = 0,
    fullAmount = 0,
    cardData,
    onCardChange,
    cardErrors,
    isSubmitting = false,
    aceptoTerminos = false,
    setAceptoTerminos,
    isOpen,
    onToggle,
}: PaymentMethodSectionProps) {
    const policy = useOrderPolicy();
    const [copiedAccountId, setCopiedAccountId] = useState<string | null>(null);
    const optionRefs = useRef<Record<string, HTMLDivElement | null>>({});

    const handleCopyNumber = (accountNumber: string, id: string) => {
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
            navigator.clipboard.writeText(accountNumber);
            setCopiedAccountId(id);
            setTimeout(() => setCopiedAccountId(null), 2000);
        }
    };

    const isN1coEnabled = process.env.NEXT_PUBLIC_ENABLE_N1CO === 'true';
    const isCardGatewayEnabled = isN1coEnabled || process.env.NEXT_PUBLIC_ENABLE_PIXELPAY === 'true';

    const visibleMethods = paymentMethods.filter((opt) => {
        if (opt.active === false) return false;
        if ((opt.type as string) === 'paypal' || opt.code === 'paypal') return false;
        if ((opt.type === 'tarjeta' || opt.code === 'tarjeta') && !isCardGatewayEnabled) return false;
        return true;
    });

    const selectedMethod = visibleMethods.find((m) => (m.code || m.id) === metodoPago);
    const isCard = metodoPago === 'tarjeta' || selectedMethod?.type === 'tarjeta';
    const isComplete = Boolean(metodoPago);

    const handleSelectMethod = (optCode: string, isDisabled: boolean) => {
        if (isDisabled) return;
        setMetodoPago(optCode);
        // Solo ajustar suavemente si el contenido expandido se sale por debajo de la pantalla
        setTimeout(() => {
            const el = optionRefs.current[optCode];
            if (!el) return;
            const rect = el.getBoundingClientRect();
            const safeBottom = window.innerHeight - 104;
            if (rect.bottom > safeBottom) {
                const delta = Math.min(rect.bottom - safeBottom, Math.max(0, rect.top - 96));
                if (delta > 16) {
                    window.scrollBy({ top: delta, behavior: 'smooth' });
                }
            }
        }, 240);
    };

    return (
        <section
            id="section-pago"
            className="relative bg-[#0a0c10]/80 backdrop-blur-xl border border-white/[0.08] rounded-2xl sm:rounded-3xl scroll-mt-24 transition-all overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent"
        >
            {/* Header del Paso 3 */}
            <button
                type="button"
                onClick={onToggle}
                className="w-full flex items-center justify-between gap-3 p-4 sm:p-6 text-left cursor-pointer select-none hover:bg-white/[0.02] transition-colors"
            >
                <div className="flex items-center gap-3 min-w-0">
                    <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black shrink-0 transition-colors ${
                            isComplete && !isOpen
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : isOpen
                                    ? 'bg-white text-black'
                                    : 'bg-white/[0.06] text-zinc-400'
                        }`}
                    >
                        {isComplete && !isOpen ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : '3'}
                    </span>

                    <div className="min-w-0">
                        <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-white">
                            Método de Pago
                        </h2>
                        {!isOpen && selectedMethod && (
                            <p className="text-xs text-zinc-400 truncate mt-0.5">
                                {selectedMethod.name}
                                {isCard && (paymentType === 'full' ? ' · Pago total (100%)' : ` · Anticipo ${policy.depositPercent}%`)}
                            </p>
                        )}
                    </div>
                </div>

                {!isOpen && (
                    <span className="text-xs font-semibold text-zinc-400 hover:text-white shrink-0">
                        {isComplete ? 'Cambiar' : 'Elegir'}
                    </span>
                )}
            </button>

            {/* Contenido del Paso 3 */}
            <AnimatePresence initial={false}>
                {isOpen && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden border-t border-white/[0.06]"
                    >
                        {/* Lista unificada con divisores finos y expansión INLINE en cada método */}
                        <div className="divide-y divide-white/[0.06]">
                            {visibleMethods.length === 0 && (
                                <p role="status" className="px-4 sm:px-6 py-5 text-sm text-zinc-300">
                                    {paymentsLoaded
                                        ? 'No pudimos cargar las formas de pago. Recarga la página o escríbenos por WhatsApp.'
                                        : 'Cargando formas de pago...'}
                                </p>
                            )}
                            {visibleMethods.map((opt) => {
                                const optCode = opt.code || opt.id;
                                const isSelected = metodoPago === optCode;
                                const isDisabled = Boolean(opt.is_coming_soon);
                                const description = fillPolicyVariables(opt.description || '', policy);
                                const isCardOption = opt.type === 'tarjeta' || optCode === 'tarjeta';
                                const isTransferOption = opt.type === 'transferencia' || optCode === 'transferencia';
                                // En efectivo solo se paga el saldo: el anticipo también va por transferencia
                                const isCashOption = opt.type === 'efectivo';

                                let IconComponent = CreditCard;
                                if (isTransferOption) IconComponent = Building2;
                                if (opt.type === 'link_pago') IconComponent = ExternalLink;
                                if (opt.type === 'efectivo') IconComponent = DollarSign;

                                return (
                                    <div
                                        key={opt.id || optCode}
                                        ref={(el) => {
                                            optionRefs.current[optCode] = el;
                                        }}
                                        className={`transition-colors scroll-mt-24 ${
                                            isSelected ? 'bg-white/[0.03]' : ''
                                        } ${isDisabled ? 'opacity-40' : ''}`}
                                    >
                                        {/* Fila seleccionable */}
                                        <button
                                            type="button"
                                            disabled={isDisabled}
                                            onClick={() => handleSelectMethod(optCode, isDisabled)}
                                            className="w-full px-4 sm:px-6 py-4 flex items-center justify-between gap-3 text-left cursor-pointer select-none hover:bg-white/[0.02] transition-colors disabled:cursor-not-allowed"
                                        >
                                            <div className="flex items-center gap-3 min-w-0">
                                                {/* Radio minimalista */}
                                                <span
                                                    className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-all ${
                                                        isSelected
                                                            ? 'border-white bg-white'
                                                            : 'border-white/25 bg-transparent'
                                                    }`}
                                                >
                                                    {isSelected && (
                                                        <span className="w-1.5 h-1.5 rounded-full bg-black" />
                                                    )}
                                                </span>

                                                <IconComponent
                                                    className={`w-4 h-4 shrink-0 transition-colors ${
                                                        isSelected ? 'text-white' : 'text-zinc-500'
                                                    }`}
                                                />

                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <span
                                                            className={`text-sm font-bold transition-colors ${
                                                                isSelected ? 'text-white' : 'text-zinc-200'
                                                            }`}
                                                        >
                                                            {opt.name}
                                                        </span>
                                                        {isCardOption && <CardBrandLogos size="sm" />}
                                                        {isDisabled && (
                                                            <span className="text-[11px] font-semibold text-amber-300">
                                                                · Próximamente
                                                            </span>
                                                        )}
                                                    </div>
                                                    {description && (
                                                        <p className="text-xs text-zinc-400 mt-0.5 leading-snug">
                                                            {description}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        </button>

                                        {/* Contenido desplegable INLINE justo debajo de la opción elegida */}
                                        <AnimatePresence initial={false}>
                                            {isSelected && isCardOption && (
                                                <motion.div
                                                    key="inline-card"
                                                    initial={{ height: 0, opacity: 0 }}
                                                    animate={{ height: 'auto', opacity: 1 }}
                                                    exit={{ height: 0, opacity: 0 }}
                                                    transition={{ duration: 0.22 }}
                                                    className="overflow-hidden"
                                                >
                                                    <div className="px-4 sm:px-6 pb-5 pt-1 space-y-4">
                                                        {setPaymentType && depositAmount > 0 && fullAmount > 0 && (
                                                            <PaymentTypeSelector
                                                                paymentType={paymentType}
                                                                onChange={setPaymentType}
                                                                depositAmount={depositAmount}
                                                                fullAmount={fullAmount}
                                                            />
                                                        )}

                                                        {isN1coEnabled && cardData && onCardChange ? (
                                                            <div className="pt-3 border-t border-white/[0.06]">
                                                                <N1coCardForm
                                                                    cardData={cardData}
                                                                    onChange={onCardChange}
                                                                    errors={cardErrors}
                                                                    disabled={isSubmitting}
                                                                />
                                                            </div>
                                                        ) : (
                                                            <div className="pt-2 flex items-center justify-between text-xs text-zinc-300">
                                                                <span className="flex items-center gap-2">
                                                                    <Lock className="w-4 h-4 text-emerald-400 shrink-0" />
                                                                    Cobro seguro en línea con protección 3D Secure
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </motion.div>
                                            )}

                                            {isSelected && (isTransferOption || isCashOption) && (
                                                <motion.div
                                                    key="inline-transfer"
                                                    initial={{ height: 0, opacity: 0 }}
                                                    animate={{ height: 'auto', opacity: 1 }}
                                                    exit={{ height: 0, opacity: 0 }}
                                                    transition={{ duration: 0.22 }}
                                                    className="overflow-hidden"
                                                >
                                                    <div className="px-4 sm:px-6 pb-5 pt-1 space-y-2.5">
                                                        <p className="text-xs text-zinc-400">
                                                            {bankAccounts.length > 0
                                                                ? `Transfiere el ${policy.depositPercent}% de anticipo a cualquiera de nuestras cuentas y sube tu comprobante al confirmar${isCashOption ? '. El saldo lo pagas en efectivo al recibir' : ''}:`
                                                                : NO_BANK_ACCOUNTS_MESSAGE}
                                                        </p>

                                                        <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                                                            {bankAccounts
                                                                .filter((b) => b.activo)
                                                                .map((bank) => {
                                                                    const isCopied = copiedAccountId === bank.id;
                                                                    return (
                                                                        <div
                                                                            key={bank.id}
                                                                            className="py-3 first:pt-2.5 last:pb-0 flex items-center justify-between gap-3"
                                                                        >
                                                                            <div className="flex items-center gap-2.5 min-w-0">
                                                                                {bank.logo && (
                                                                                    <div className="relative w-7 h-7 rounded-lg bg-white p-1 shrink-0 overflow-hidden">
                                                                                        <Image
                                                                                            src={bank.logo}
                                                                                            alt={bank.banco}
                                                                                            fill
                                                                                            sizes="28px"
                                                                                            className="object-contain p-0.5"
                                                                                        />
                                                                                    </div>
                                                                                )}
                                                                                <div className="min-w-0">
                                                                                    <p className="text-xs font-bold text-white truncate">
                                                                                        {bank.banco}{' '}
                                                                                        <span className="text-zinc-500 font-normal">
                                                                                            · {bank.tipo}
                                                                                        </span>
                                                                                    </p>
                                                                                    <p className="text-sm font-mono font-black text-white select-all mt-0.5">
                                                                                        {bank.numero}
                                                                                    </p>
                                                                                    <p className="text-[11px] text-zinc-500 truncate">
                                                                                        {bank.titular}
                                                                                    </p>
                                                                                </div>
                                                                            </div>

                                                                            <button
                                                                                type="button"
                                                                                onClick={() => handleCopyNumber(bank.numero, bank.id)}
                                                                                className={buttonClass('secondary', 'sm', 'shrink-0')}
                                                                            >
                                                                                {isCopied ? (
                                                                                    <>
                                                                                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                                                                                        <span className="text-emerald-400">Listo</span>
                                                                                    </>
                                                                                ) : (
                                                                                    <>
                                                                                        <Copy className="w-3.5 h-3.5" />
                                                                                        <span>Copiar</span>
                                                                                    </>
                                                                                )}
                                                                            </button>
                                                                        </div>
                                                                    );
                                                                })}
                                                        </div>
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Términos y condiciones inline en móvil (Ley de Proximidad: justo donde termina el cliente antes de pulsar el CTA fijo) */}
                        {setAceptoTerminos && (
                            <div className="lg:hidden px-4 sm:px-6 py-4 border-t border-white/[0.06]">
                                <label className="flex items-start gap-3 cursor-pointer group select-none">
                                    <span
                                        className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-all ${
                                            aceptoTerminos
                                                ? 'bg-white border-white text-black'
                                                : 'border-white/25 bg-black/40 group-hover:border-white/45'
                                        }`}
                                    >
                                        {aceptoTerminos && <CheckCircle2 className="w-3.5 h-3.5 stroke-[3]" />}
                                    </span>
                                    <input
                                        type="checkbox"
                                        className="hidden"
                                        checked={aceptoTerminos}
                                        onChange={(e) => setAceptoTerminos(e.target.checked)}
                                    />
                                    <span className="text-xs text-zinc-300 leading-snug">
                                        Acepto los{' '}
                                        <a
                                            href="/legal/terminos"
                                            target="_blank"
                                            className="text-white underline underline-offset-2"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            términos de servicio
                                        </a>{' '}
                                        y políticas de entrega.
                                    </span>
                                </label>
                            </div>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </section>
    );
}
