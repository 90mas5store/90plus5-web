'use client';

import { useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
    ArrowLeft,
    Building2,
    Check,
    CheckCircle2,
    Copy,
    CreditCard,
    ImageIcon,
    Loader2,
    MessageCircle,
    ShieldCheck,
    Upload,
    X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import type { BankAccountRecord } from '@/lib/config/banks';
import { BUSINESS_LOGIC } from '@/lib/constants';
import N1coCardForm, {
    INITIAL_N1CO_CARD_DATA,
    parseCardExpiry,
    validateN1coCardForm,
    type N1coCardFormData,
    type N1coCardFormErrors,
} from '@/components/checkout/N1coCardForm';
import N1co3DSModal from '@/components/checkout/N1co3DSModal';

interface OrderSummaryItem {
    label: string;
    size: string | null;
    quantity: number;
}

export interface OrderPaymentCenterProps {
    orderId: string;
    orderNumber: string;
    firstName: string;
    isCancelled: boolean;
    initialTotal: number;
    initialDeposit: number;
    initialPaid: number;
    initialRemaining: number;
    initialPendingProofCount: number;
    items: OrderSummaryItem[];
    bankAccounts: BankAccountRecord[];
    n1coEnabled: boolean;
}

type PaymentTab = 'card' | 'transfer';
type AmountMode = 'full' | 'deposit' | 'custom';

interface Balance3DSState {
    challengeToken: string;
    authenticationId: string;
    authenticationUrl: string;
}

interface CompletedCardPayment {
    amountPaid: number;
    authorizationCode: string;
    newRemaining: number;
}

const ALLOWED_PROOF_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_PROOF_MB = 10;
const MIN_CARD_ABONO = 50;

function formatL(val: number): string {
    return `L ${val.toLocaleString('es-HN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function OrderPaymentCenter({
    orderId,
    orderNumber,
    firstName,
    isCancelled,
    initialTotal,
    initialDeposit,
    initialPaid,
    initialRemaining,
    initialPendingProofCount,
    items,
    bankAccounts,
    n1coEnabled,
}: OrderPaymentCenterProps) {
    const [paidAmount, setPaidAmount] = useState(initialPaid);
    const [remainingBalance, setRemainingBalance] = useState(initialRemaining);
    const [pendingProofCount, setPendingProofCount] = useState(initialPendingProofCount);

    const [activeTab, setActiveTab] = useState<PaymentTab>(n1coEnabled ? 'card' : 'transfer');

    // Monto a abonar hoy
    const showDepositPreset = paidAmount <= 0.01 && initialDeposit > 0 && initialDeposit < remainingBalance - 1;
    const [amountMode, setAmountMode] = useState<AmountMode>(showDepositPreset ? 'deposit' : 'full');
    const [customAmountStr, setCustomAmountStr] = useState<string>('');

    // Estado tarjeta n1co
    const [cardData, setCardData] = useState<N1coCardFormData>(INITIAL_N1CO_CARD_DATA);
    const [cardErrors, setCardErrors] = useState<N1coCardFormErrors>({});
    const [cardSubmitting, setCardSubmitting] = useState(false);
    const [challenge3DS, setChallenge3DS] = useState<Balance3DSState | null>(null);
    const [finalizing3DS, setFinalizing3DS] = useState(false);
    const [completedCardPayment, setCompletedCardPayment] = useState<CompletedCardPayment | null>(null);

    // Estado transferencia + comprobante
    const [copiedKey, setCopiedKey] = useState<string | null>(null);
    const [selectedBank, setSelectedBank] = useState<string>(bankAccounts[0]?.banco || '');
    const [proofFile, setProofFile] = useState<File | null>(null);
    const [proofPreview, setProofPreview] = useState<string | null>(null);
    const [proofUploading, setProofUploading] = useState(false);
    const [proofSubmitted, setProofSubmitted] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const paidPct = initialTotal > 0 ? Math.min(100, Math.round((paidAmount / initialTotal) * 100)) : 0;
    const isFullyPaid = remainingBalance <= 0.01;

    const minCardAllowed = Math.min(MIN_CARD_ABONO, remainingBalance);

    const selectedAmount = (() => {
        if (amountMode === 'full') return remainingBalance;
        if (amountMode === 'deposit' && showDepositPreset) return Math.min(initialDeposit, remainingBalance);
        const parsed = parseFloat(customAmountStr);
        return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed * 100) / 100 : 0;
    })();

    const isAmountValid =
        selectedAmount > 0 &&
        selectedAmount <= remainingBalance + 0.01 &&
        (activeTab !== 'card' || selectedAmount >= minCardAllowed - 0.01);

    const projectedRemaining = Math.max(0, Math.round((remainingBalance - selectedAmount) * 100) / 100);

    const whatsappUrl = `https://wa.me/${BUSINESS_LOGIC.CONTACT.WHATSAPP_NUMBER}?text=${encodeURIComponent(
        `Hola 90+5 Store, consulto sobre el pago de mi pedido #${orderNumber} (saldo actual: ${formatL(remainingBalance)}).`
    )}`;

    const handleCopy = (value: string, key: string, label: string) => {
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
            navigator.clipboard.writeText(value);
            setCopiedKey(key);
            toast.success(`${label} copiado`);
            setTimeout(() => setCopiedKey(null), 2000);
        }
    };

    const handleCardChange = useCallback((next: N1coCardFormData) => {
        setCardData(next);
        setCardErrors((prev) => (Object.keys(prev).length > 0 ? {} : prev));
    }, []);

    const applyCardSuccess = useCallback((data: {
        amount_paid: number;
        totalPaid: number;
        remainingBalance: number;
        authorizationCode: string;
    }) => {
        setPaidAmount(data.totalPaid);
        setRemainingBalance(data.remainingBalance);
        setCardData(INITIAL_N1CO_CARD_DATA);
        setChallenge3DS(null);
        setFinalizing3DS(false);
        setAmountMode('full');
        setCustomAmountStr('');
        setCompletedCardPayment({
            amountPaid: data.amount_paid,
            authorizationCode: data.authorizationCode,
            newRemaining: data.remainingBalance,
        });
        toast.success(
            data.remainingBalance <= 0.01
                ? '¡Pedido 100% saldado!'
                : `¡Abono de ${formatL(data.amount_paid)} confirmado!`
        );
    }, []);

    const handleCardSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (cardSubmitting || isFullyPaid) return;

        if (!isAmountValid) {
            toast.error(
                selectedAmount < minCardAllowed
                    ? `El abono mínimo con tarjeta es ${formatL(minCardAllowed)}`
                    : `Ingresa un monto entre ${formatL(minCardAllowed)} y ${formatL(remainingBalance)}`
            );
            return;
        }

        const cErrors = validateN1coCardForm(cardData);
        if (Object.keys(cErrors).length > 0) {
            setCardErrors(cErrors);
            toast.error('Revisa los datos de tu tarjeta');
            return;
        }

        const parsedExp = parseCardExpiry(cardData.expiry);
        if (!parsedExp) {
            toast.error('Fecha de vencimiento inválida');
            return;
        }

        setCardSubmitting(true);
        setCompletedCardPayment(null);
        try {
            const res = await fetch('/api/payments/n1co/balance/charge', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    orderId,
                    amount: selectedAmount,
                    card: {
                        number: cardData.number.replace(/\D/g, ''),
                        cardHolder: cardData.cardHolder.trim(),
                        expirationMonth: parsedExp.month,
                        expirationYear: parsedExp.year,
                        cvv: cardData.cvv.replace(/\D/g, ''),
                    },
                }),
            });

            const result = await res.json();
            if (!res.ok || !result.success) {
                throw new Error(result.error || 'No se pudo procesar el cobro con tarjeta.');
            }

            if (result.status === 'SUCCEEDED') {
                applyCardSuccess(result);
                return;
            }

            if (result.status === 'AUTHENTICATION_REQUIRED' && result.authentication?.url && result.challenge_token) {
                setChallenge3DS({
                    challengeToken: result.challenge_token,
                    authenticationId: result.authentication.id,
                    authenticationUrl: result.authentication.url,
                });
                return;
            }

            throw new Error(result.error || 'Respuesta inesperada de la pasarela.');
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Error al procesar el pago.');
        } finally {
            setCardSubmitting(false);
        }
    };

    const handle3DSSuccess = useCallback(async (authId: string) => {
        if (!challenge3DS) return;
        setFinalizing3DS(true);
        try {
            const res = await fetch('/api/payments/n1co/balance/complete-3ds', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    challenge_token: challenge3DS.challengeToken,
                    authentication_id: authId,
                }),
            });
            const result = await res.json();
            if (!res.ok || !result.success || result.status !== 'SUCCEEDED') {
                throw new Error(result.error || 'El banco no aprobó la autenticación 3DS.');
            }
            applyCardSuccess(result);
        } catch (err: unknown) {
            setChallenge3DS(null);
            setFinalizing3DS(false);
            toast.error(err instanceof Error ? err.message : 'Error al confirmar 3DS.');
        }
    }, [applyCardSuccess, challenge3DS]);

    const handle3DSFailure = useCallback((msg: string) => {
        setChallenge3DS(null);
        setFinalizing3DS(false);
        toast.error(msg || 'La verificación 3D Secure no se completó.');
    }, []);

    const handle3DSCancel = useCallback(() => {
        setChallenge3DS(null);
        setFinalizing3DS(false);
        toast('Verificación cancelada. Puedes intentarlo de nuevo.');
    }, []);

    // Handlers comprobante transferencia
    const handleProofFile = useCallback((file: File) => {
        if (!ALLOWED_PROOF_TYPES.includes(file.type)) {
            toast.error('Formato no permitido. Usa JPG, PNG o WEBP.');
            return;
        }
        if (file.size > MAX_PROOF_MB * 1024 * 1024) {
            toast.error(`La imagen no debe superar ${MAX_PROOF_MB} MB.`);
            return;
        }
        setProofFile(file);
        setProofPreview(URL.createObjectURL(file));
    }, []);

    const handleProofSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!proofFile || proofUploading) return;
        if (!isAmountValid) {
            toast.error(`Ingresa un monto válido (máximo ${formatL(remainingBalance)})`);
            return;
        }

        setProofUploading(true);
        try {
            const formData = new FormData();
            formData.append('orderId', orderId);
            formData.append('amount', selectedAmount.toFixed(2));
            if (selectedBank) formData.append('bank', selectedBank);
            formData.append('file', proofFile);

            const res = await fetch('/api/payments/proof', {
                method: 'POST',
                body: formData,
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
                throw new Error(data.error || 'No se pudo subir el comprobante.');
            }

            setProofSubmitted(true);
            setPendingProofCount((c) => c + 1);
            setProofFile(null);
            setProofPreview(null);
            toast.success('Comprobante enviado correctamente');
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Error al subir comprobante.');
        } finally {
            setProofUploading(false);
        }
    };

    return (
        <main className="min-h-dvh bg-[#07080a] text-white pt-24 pb-16 px-4 sm:px-6 relative overflow-hidden">
            {/* Ambient glow sutil */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[640px] h-[360px] bg-primary/[0.04] blur-[140px] -z-10 pointer-events-none" />

            <div className="max-w-5xl mx-auto space-y-5 relative">
                {/* Breadcrumb */}
                <div className="flex items-center justify-between gap-2 text-xs">
                    <Link
                        href={`/rastreo?order=${encodeURIComponent(orderId)}`}
                        className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-neutral-400 hover:text-white transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Volver al rastreo</span>
                    </Link>
                    <span className="font-mono font-bold text-neutral-400">
                        Pedido #{orderNumber}
                    </span>
                </div>

                {/* Layout 2 columnas en PC (5/7, 100% relative) · 1 columna natural en móvil */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
                    {/* Columna Izquierda: Resumen y Estado de Cuenta */}
                    <div className="lg:col-span-5 space-y-4">
                        <section className="rounded-2xl sm:rounded-3xl bg-[#0a0c10]/85 border border-white/[0.08] p-5 sm:p-6 backdrop-blur-xl relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent">
                            <div className="flex items-baseline justify-between gap-3 pb-4 border-b border-white/[0.06]">
                                <div>
                                    <h1 className="text-lg sm:text-xl font-black tracking-tight text-white">
                                        {isFullyPaid ? 'Pedido Saldado' : 'Pagar o Abonar Saldo'}
                                    </h1>
                                    <p className="text-xs text-neutral-400 mt-0.5">
                                        Hola {firstName} · {items.reduce((s, i) => s + i.quantity, 0)}{' '}
                                        {items.reduce((s, i) => s + i.quantity, 0) === 1 ? 'artículo' : 'artículos'}
                                    </p>
                                </div>

                                <span
                                    className={`inline-flex items-center gap-1.5 text-xs font-bold shrink-0 ${
                                        isCancelled
                                            ? 'text-rose-400'
                                            : isFullyPaid
                                                ? 'text-emerald-400'
                                                : 'text-amber-300'
                                    }`}
                                >
                                    <span
                                        className={`w-1.5 h-1.5 rounded-full ${
                                            isCancelled
                                                ? 'bg-rose-400'
                                                : isFullyPaid
                                                    ? 'bg-emerald-400'
                                                    : 'bg-amber-400'
                                        }`}
                                    />
                                    {isCancelled ? 'Cancelado' : isFullyPaid ? '100% Saldado' : 'Saldo pendiente'}
                                </span>
                            </div>

                            {/* Cifras financieras */}
                            <div className="pt-4 space-y-2.5 text-xs sm:text-sm">
                                <div className="flex justify-between text-neutral-400">
                                    <span>Total del pedido</span>
                                    <span className="font-mono font-semibold text-white">{formatL(initialTotal)}</span>
                                </div>
                                <div className="flex justify-between text-neutral-400">
                                    <span>Total pagado ({paidPct}%)</span>
                                    <span className="font-mono font-semibold text-emerald-400">{formatL(paidAmount)}</span>
                                </div>

                                <div className="py-1">
                                    <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                                        <div
                                            style={{ width: `${paidPct}%` }}
                                            className={`h-full rounded-full transition-all duration-500 ${
                                                isFullyPaid ? 'bg-emerald-400' : 'bg-amber-400'
                                            }`}
                                        />
                                    </div>
                                </div>

                                <div className="pt-2.5 border-t border-white/[0.06] flex items-baseline justify-between">
                                    <span className="font-bold text-white">Saldo por liquidar</span>
                                    <span
                                        className={`font-mono text-xl sm:text-2xl font-black tracking-tight ${
                                            isFullyPaid ? 'text-emerald-400' : 'text-white'
                                        }`}
                                    >
                                        {isFullyPaid ? 'L 0.00' : formatL(remainingBalance)}
                                    </span>
                                </div>

                                {pendingProofCount > 0 && !isFullyPaid && (
                                    <p className="text-[11px] text-amber-300/90 pt-1">
                                        Tienes {pendingProofCount}{' '}
                                        {pendingProofCount === 1 ? 'comprobante' : 'comprobantes'} de transferencia en verificación (se acredita en menos de 24h).
                                    </p>
                                )}
                            </div>

                            {/* Artículos del pedido (resumen compacto en flujo limpio) */}
                            {items.length > 0 && (
                                <div className="mt-5 pt-4 border-t border-white/[0.06] space-y-2">
                                    <span className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                                        Resumen del pedido
                                    </span>
                                    <div className="divide-y divide-white/[0.06]">
                                        {items.map((item, idx) => (
                                            <div key={idx} className="py-2 first:pt-1 last:pb-0 flex items-baseline justify-between gap-2 text-xs">
                                                <span className="text-neutral-200 font-medium truncate">
                                                    {item.label}
                                                    {item.size && (
                                                        <span className="text-neutral-500"> · Talla {item.size}</span>
                                                    )}
                                                </span>
                                                <span className="font-mono text-neutral-400 shrink-0">
                                                    x{item.quantity}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </section>

                        {/* Ayuda discreta por WhatsApp (visible bajo resumen en PC) */}
                        <div className="hidden lg:block px-1">
                            <a
                                href={whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-400 hover:text-emerald-400 transition-colors"
                            >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>¿Tienes dudas con tu pago? Escribir por WhatsApp</span>
                            </a>
                        </div>
                    </div>

                    {/* Columna Derecha: Acción de Pago / Abono */}
                    <div className="lg:col-span-7 space-y-4">
                        {/* Confirmación inmediata tras pago aprobado con tarjeta */}
                        {completedCardPayment && (
                            <section className="rounded-2xl sm:rounded-3xl bg-emerald-500/10 border border-emerald-500/25 p-5 sm:p-6 space-y-3">
                                <div className="flex items-start gap-3">
                                    <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
                                    <div className="space-y-1">
                                        <h2 className="text-base font-black text-white">
                                            {completedCardPayment.newRemaining <= 0.01
                                                ? '¡Pago aprobado · Pedido 100% saldado!'
                                                : `¡Abono de ${formatL(completedCardPayment.amountPaid)} aprobado!`}
                                        </h2>
                                        <p className="text-xs text-neutral-300 leading-relaxed">
                                            Autorización <span className="font-mono font-bold text-white">{completedCardPayment.authorizationCode}</span> ·
                                            Te enviamos el recibo a tu correo.
                                            {completedCardPayment.newRemaining > 0.01 && (
                                                <> Saldo restante: <strong className="font-mono text-white">{formatL(completedCardPayment.newRemaining)}</strong>.</>
                                            )}
                                        </p>
                                    </div>
                                </div>
                                <Link
                                    href={`/rastreo?order=${encodeURIComponent(orderId)}`}
                                    className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-white text-black font-extrabold text-xs hover:bg-neutral-200 transition-all"
                                >
                                    Ver progreso en Rastreo
                                </Link>
                            </section>
                        )}

                        {/* Confirmación tras subir comprobante */}
                        {proofSubmitted && !isFullyPaid && (
                            <section className="rounded-2xl sm:rounded-3xl bg-emerald-500/10 border border-emerald-500/25 p-5 sm:p-6 space-y-3">
                                <div className="flex items-start gap-3">
                                    <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
                                    <div className="space-y-1">
                                        <h2 className="text-base font-black text-white">¡Comprobante recibido!</h2>
                                        <p className="text-xs text-neutral-300 leading-relaxed">
                                            Nuestro equipo verificará tu transferencia en menos de 24 horas y te enviaremos un correo al acreditarlo.
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <Link
                                        href={`/rastreo?order=${encodeURIComponent(orderId)}`}
                                        className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-white text-black font-extrabold text-xs hover:bg-neutral-200 transition-all"
                                    >
                                        Volver al rastreo
                                    </Link>
                                    <button
                                        type="button"
                                        onClick={() => setProofSubmitted(false)}
                                        className="text-xs font-semibold text-neutral-300 hover:text-white py-2 cursor-pointer"
                                    >
                                        Subir otro comprobante
                                    </button>
                                </div>
                            </section>
                        )}

                        {/* Estado cancelado o saldado */}
                        {isCancelled ? (
                            <section className="rounded-2xl sm:rounded-3xl bg-[#0a0c10]/85 border border-white/[0.08] p-6 text-center space-y-3">
                                <p className="text-sm text-neutral-300">
                                    Este pedido fue cancelado y no requiere pagos pendientes.
                                </p>
                                <Link
                                    href="/catalogo"
                                    className="inline-flex items-center justify-center px-5 py-3 rounded-xl bg-white text-black font-extrabold text-xs sm:text-sm hover:bg-neutral-200 transition-all"
                                >
                                    Explorar catálogo
                                </Link>
                            </section>
                        ) : isFullyPaid ? (
                            <section className="rounded-2xl sm:rounded-3xl bg-[#0a0c10]/85 border border-white/[0.08] p-6 text-center space-y-4">
                                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center mx-auto text-emerald-400">
                                    <ShieldCheck className="w-6 h-6" />
                                </div>
                                <div className="space-y-1">
                                    <h2 className="text-lg font-black text-white">No tienes pagos pendientes</h2>
                                    <p className="text-xs sm:text-sm text-neutral-400">
                                        Tu pedido está 100% saldado y saldrá directo hacia ti en cuanto esté listo.
                                    </p>
                                </div>
                                <Link
                                    href={`/rastreo?order=${encodeURIComponent(orderId)}`}
                                    className="inline-flex items-center justify-center px-5 py-3 rounded-xl bg-white text-black font-extrabold text-xs sm:text-sm hover:bg-neutral-200 transition-all"
                                >
                                    Seguir mi pedido
                                </Link>
                            </section>
                        ) : (
                            /* Bloque principal de pago / abono */
                            <section className="rounded-2xl sm:rounded-3xl bg-[#0a0c10]/85 border border-white/[0.08] p-5 sm:p-6 backdrop-blur-xl relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent space-y-5">
                        {/* 1. Monto a pagar hoy (Saldar todo o Abono parcial) */}
                        <div className="space-y-3">
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                                ¿Cuánto deseas pagar hoy?
                            </label>

                            <div className={`grid gap-1.5 bg-white/[0.04] p-1 rounded-xl border border-white/[0.06] ${showDepositPreset ? 'grid-cols-3' : 'grid-cols-2'}`}>
                                <button
                                    type="button"
                                    onClick={() => setAmountMode('full')}
                                    className={`py-2.5 px-2 rounded-lg text-xs transition-all cursor-pointer ${
                                        amountMode === 'full'
                                            ? 'bg-white text-black font-extrabold shadow-xs'
                                            : 'text-neutral-300 hover:text-white hover:bg-white/5 font-semibold'
                                    }`}
                                >
                                    Saldar ({formatL(remainingBalance)})
                                </button>

                                {showDepositPreset && (
                                    <button
                                        type="button"
                                        onClick={() => setAmountMode('deposit')}
                                        className={`py-2.5 px-2 rounded-lg text-xs transition-all cursor-pointer ${
                                            amountMode === 'deposit'
                                                ? 'bg-white text-black font-extrabold shadow-xs'
                                                : 'text-neutral-300 hover:text-white hover:bg-white/5 font-semibold'
                                        }`}
                                    >
                                        50% ({formatL(initialDeposit)})
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={() => {
                                        setAmountMode('custom');
                                        if (!customAmountStr) {
                                            const half = Math.max(minCardAllowed, Math.round(remainingBalance / 2));
                                            setCustomAmountStr(String(Math.min(half, remainingBalance)));
                                        }
                                    }}
                                    className={`py-2.5 px-2 rounded-lg text-xs transition-all cursor-pointer ${
                                        amountMode === 'custom'
                                            ? 'bg-white text-black font-extrabold shadow-xs'
                                            : 'text-neutral-300 hover:text-white hover:bg-white/5 font-semibold'
                                    }`}
                                >
                                    Otro monto (Abono)
                                </button>
                            </div>

                            {amountMode === 'custom' && (
                                <div className="space-y-2 pt-1">
                                    <div className="relative">
                                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 font-mono font-bold text-base">
                                            L
                                        </span>
                                        <input
                                            type="number"
                                            inputMode="decimal"
                                            step="0.01"
                                            min={activeTab === 'card' ? minCardAllowed : 1}
                                            max={remainingBalance}
                                            placeholder={remainingBalance.toFixed(2)}
                                            value={customAmountStr}
                                            onChange={(e) => setCustomAmountStr(e.target.value)}
                                            className="w-full bg-black/50 border border-white/[0.1] rounded-xl pl-9 pr-4 py-3 text-xl font-black font-mono text-white placeholder:text-neutral-600 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all"
                                        />
                                    </div>
                                    <div className="flex items-center justify-between text-[11px] text-neutral-400">
                                        <span>
                                            {activeTab === 'card' ? `Mínimo ${formatL(minCardAllowed)} · ` : ''}
                                            Máximo {formatL(remainingBalance)}
                                        </span>
                                        {isAmountValid && (
                                            <span className="font-mono text-emerald-400 font-semibold">
                                                Nuevo saldo: {formatL(projectedRemaining)}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* 2. Selector de método: Tarjeta vs Transferencia */}
                        <div className="pt-5 border-t border-white/[0.06] space-y-5">
                            {n1coEnabled && (
                                <div className="grid grid-cols-2 gap-1 bg-white/[0.04] p-1 rounded-xl border border-white/[0.06]">
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('card')}
                                        className={`py-2.5 px-3 rounded-lg text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                                            activeTab === 'card'
                                                ? 'bg-white text-black font-extrabold shadow-xs'
                                                : 'text-neutral-300 hover:text-white hover:bg-white/5 font-semibold'
                                        }`}
                                    >
                                        <CreditCard className="w-4 h-4" />
                                        <span>Tarjeta</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('transfer')}
                                        className={`py-2.5 px-3 rounded-lg text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                                            activeTab === 'transfer'
                                                ? 'bg-white text-black font-extrabold shadow-xs'
                                                : 'text-neutral-300 hover:text-white hover:bg-white/5 font-semibold'
                                        }`}
                                    >
                                        <Building2 className="w-4 h-4" />
                                        <span>Transferencia</span>
                                    </button>
                                </div>
                            )}

                            {/* TAB TARJETA (n1co + 3DS) */}
                            {activeTab === 'card' && n1coEnabled && (
                                <form onSubmit={handleCardSubmit} className="space-y-5">
                                    <N1coCardForm
                                        cardData={cardData}
                                        onChange={handleCardChange}
                                        errors={cardErrors}
                                        disabled={cardSubmitting}
                                    />

                                    <button
                                        type="submit"
                                        disabled={cardSubmitting || !isAmountValid}
                                        className="w-full py-3.5 px-4 rounded-xl bg-white hover:bg-neutral-200 text-black font-extrabold text-xs sm:text-sm transition-all active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
                                    >
                                        {cardSubmitting ? (
                                            <>
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                <span>Procesando pago seguro...</span>
                                            </>
                                        ) : (
                                            <>
                                                <CreditCard className="w-4 h-4" />
                                                <span>
                                                    {isAmountValid
                                                        ? `Pagar ${formatL(selectedAmount)} con Tarjeta`
                                                        : 'Ingresa un monto válido'}
                                                </span>
                                            </>
                                        )}
                                    </button>
                                </form>
                            )}

                            {/* TAB TRANSFERENCIA BANCARIA + SUBIR COMPROBANTE */}
                            {activeTab === 'transfer' && (
                                <form onSubmit={handleProofSubmit} className="space-y-6">
                                    {/* Cuentas oficiales */}
                                    <div className="space-y-2.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                                                Cuentas bancarias oficiales
                                            </span>
                                            {isAmountValid && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleCopy(selectedAmount.toFixed(2), 'monto', 'Monto')}
                                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-300 hover:text-white cursor-pointer"
                                                >
                                                    {copiedKey === 'monto' ? (
                                                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                                                    ) : (
                                                        <Copy className="w-3.5 h-3.5 text-neutral-400" />
                                                    )}
                                                    <span>Copiar {formatL(selectedAmount)}</span>
                                                </button>
                                            )}
                                        </div>

                                        <div className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
                                            {bankAccounts.map((bank) => {
                                                const isPicked = selectedBank === bank.banco;
                                                return (
                                                    <div
                                                        key={bank.id}
                                                        onClick={() => setSelectedBank(bank.banco)}
                                                        className="py-3.5 flex items-center justify-between gap-3 cursor-pointer"
                                                    >
                                                        <div className="flex items-center gap-3 min-w-0">
                                                            {bank.logo ? (
                                                                <div className="relative w-8 h-8 rounded-lg bg-white p-1 shrink-0 overflow-hidden">
                                                                    <Image
                                                                        src={bank.logo}
                                                                        alt={bank.banco}
                                                                        fill
                                                                        sizes="32px"
                                                                        className="object-contain p-0.5"
                                                                    />
                                                                </div>
                                                            ) : (
                                                                <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                                                                    <Building2 className="w-4 h-4 text-neutral-400" />
                                                                </div>
                                                            )}
                                                            <div className="min-w-0">
                                                                <p className="text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
                                                                    <span>{bank.banco}</span>
                                                                    {isPicked && (
                                                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                                                                    )}
                                                                </p>
                                                                <p className="text-[11px] text-neutral-400 truncate">
                                                                    {bank.tipo} · {bank.titular}
                                                                </p>
                                                                <p className="font-mono text-sm font-black text-white tracking-wide mt-0.5 select-all">
                                                                    {bank.numero}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setSelectedBank(bank.banco);
                                                                handleCopy(bank.numero, bank.id, `Cuenta ${bank.banco}`);
                                                            }}
                                                            className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-bold text-neutral-200 inline-flex items-center gap-1.5 shrink-0 transition-all active:scale-95 cursor-pointer"
                                                        >
                                                            {copiedKey === bank.id ? (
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

                                    {/* Subir comprobante */}
                                    <div className="space-y-2.5">
                                        <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                                            Adjunta tu comprobante de transferencia
                                        </label>

                                        <div
                                            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                                            onDragLeave={() => setIsDragging(false)}
                                            onDrop={(e) => {
                                                e.preventDefault();
                                                setIsDragging(false);
                                                const dropped = e.dataTransfer.files[0];
                                                if (dropped) handleProofFile(dropped);
                                            }}
                                            className={`relative rounded-2xl border border-dashed transition-all overflow-hidden ${
                                                isDragging
                                                    ? 'border-white/50 bg-white/[0.06]'
                                                    : 'border-white/15 bg-black/40 hover:border-white/30'
                                            }`}
                                        >
                                            {proofPreview ? (
                                                <div className="relative h-56 w-full">
                                                    <Image
                                                        src={proofPreview}
                                                        alt="Vista previa comprobante"
                                                        fill
                                                        className="object-contain p-3"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setProofFile(null);
                                                            setProofPreview(null);
                                                            if (fileInputRef.current) fileInputRef.current.value = '';
                                                        }}
                                                        aria-label="Quitar imagen"
                                                        className="absolute top-3 right-3 p-1.5 rounded-lg bg-black/75 text-white hover:bg-black cursor-pointer"
                                                    >
                                                        <X className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() => fileInputRef.current?.click()}
                                                    className="w-full py-7 px-4 flex flex-col items-center justify-center gap-2 text-center cursor-pointer"
                                                >
                                                    <div className="w-10 h-10 rounded-xl bg-white/[0.06] flex items-center justify-center text-neutral-300">
                                                        <ImageIcon className="w-5 h-5" />
                                                    </div>
                                                    <p className="text-xs sm:text-sm font-bold text-white">
                                                        Toca para subir captura o foto
                                                    </p>
                                                    <p className="text-[11px] text-neutral-500">
                                                        JPG, PNG o WEBP · Máx. {MAX_PROOF_MB} MB
                                                    </p>
                                                </button>
                                            )}

                                            <input
                                                ref={fileInputRef}
                                                type="file"
                                                accept="image/jpeg,image/png,image/webp"
                                                onChange={(e) => {
                                                    const f = e.target.files?.[0];
                                                    if (f) handleProofFile(f);
                                                }}
                                                className="hidden"
                                            />
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={!proofFile || proofUploading || !isAmountValid}
                                        className="w-full py-3.5 px-4 rounded-xl bg-white hover:bg-neutral-200 text-black font-extrabold text-xs sm:text-sm transition-all active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
                                    >
                                        {proofUploading ? (
                                            <>
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                <span>Enviando comprobante...</span>
                                            </>
                                        ) : (
                                            <>
                                                <Upload className="w-4 h-4" />
                                                <span>
                                                    {isAmountValid
                                                        ? `Enviar comprobante (${formatL(selectedAmount)})`
                                                        : 'Ingresa un monto válido'}
                                                </span>
                                            </>
                                        )}
                                    </button>
                                </form>
                            )}
                        </div>
                        </section>
                    )}
                    </div>
                </div>

                {/* Ayuda discreta por WhatsApp (móvil) */}
                <div className="lg:hidden text-center pt-1">
                    <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-400 hover:text-emerald-400 transition-colors"
                    >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>¿Tienes dudas con tu pago? Escribir por WhatsApp</span>
                    </a>
                </div>
            </div>

            {/* Modal 3D Secure n1co */}
            <N1co3DSModal
                isOpen={Boolean(challenge3DS)}
                authenticationUrl={challenge3DS?.authenticationUrl ?? null}
                authenticationId={challenge3DS?.authenticationId ?? null}
                isFinalizing={finalizing3DS}
                onSuccess={handle3DSSuccess}
                onFailure={handle3DSFailure}
                onCancel={handle3DSCancel}
            />
        </main>
    );
}
