'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { BUSINESS_LOGIC } from '@/lib/constants';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ShieldCheck, ShoppingBag, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from '@/lib/motion';
import { useCart } from '@/context/CartContext';
import useToastMessage from '@/hooks/useToastMessage';
import { calcDeposit, calcShippingCost } from '@/lib/config/orderPolicy';
import type { PaymentMethodConfig, BankAccountRecord } from '@/lib/config/banks';
import { CreateOrderPayload, ToastHook } from '@/types/checkout';
import { useCheckoutForm } from '@/hooks/useCheckoutForm';
import { useDiscountCoupon } from '@/hooks/useDiscountCoupon';
import EmptyCartState from '@/components/checkout/EmptyCartState';
import PersonalInfoSection from '@/components/checkout/PersonalInfoSection';
import ShippingDetailsSection from '@/components/checkout/ShippingDetailsSection';
import PaymentMethodSection from '@/components/checkout/PaymentMethodSection';
import OrderSummarySidebar from '@/components/checkout/OrderSummarySidebar';
import MobileCheckoutBar from '@/components/checkout/MobileCheckoutBar';
import N1co3DSModal from '@/components/checkout/N1co3DSModal';
import {
    INITIAL_N1CO_CARD_DATA,
    parseCardExpiry,
    validateN1coCardForm,
    type N1coCardFormData,
    type N1coCardFormErrors,
} from '@/components/checkout/N1coCardForm';
import { trackPurchaseOnce } from '@/components/analytics/AnalyticsTracker';
import { buttonClass } from '@/lib/ui/button';
import { rememberCheckoutCustomerName } from '@/lib/checkout/customerName';
import { useOrderPolicy } from '@/context/OrderPolicyContext';

interface N1co3DSState {
    challengeToken: string;
    authenticationId: string;
    authenticationUrl: string;
}

export default function CheckoutPage() {
    const policy = useOrderPolicy();
    const router = useRouter();
    const { items, total, clearCart } = useCart();
    const toastMsg = useToastMessage() as ToastHook;

    const {
        formData,
        errores,
        uniqueDepartments,
        municipalities,
        handleChange,
        handleDepartmentChange,
        handleBlur,
        validateForm,
        detectLocation,
    } = useCheckoutForm(toastMsg);

    const {
        discountCode,
        setDiscountCode,
        discountState,
        discountLoading,
        discountError,
        setDiscountError,
        applyDiscount,
        removeDiscount,
    } = useDiscountCoupon();

    const [metodoPago, setMetodoPago] = useState('');
    const [paymentType, setPaymentType] = useState<'deposit' | 'full'>('deposit');
    const [paymentMethods, setPaymentMethods] = useState<PaymentMethodConfig[]>([]);
    const [bankAccounts, setBankAccounts] = useState<BankAccountRecord[]>([]);
    const [paymentsLoaded, setPaymentsLoaded] = useState(false);
    const [aceptoTerminos, setAceptoTerminos] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [orderSuccess, setOrderSuccess] = useState(false);
    const submitLock = useRef(false);

    // 💳 Estado del formulario de tarjeta y desafío 3DS (n1co)
    const [cardData, setCardData] = useState<N1coCardFormData>(INITIAL_N1CO_CARD_DATA);
    const [cardErrors, setCardErrors] = useState<N1coCardFormErrors>({});
    const [n1co3DSState, setN1co3DSState] = useState<N1co3DSState | null>(null);
    const [isFinalizing3DS, setIsFinalizing3DS] = useState(false);

    const isN1coEnabled = process.env.NEXT_PUBLIC_ENABLE_N1CO === 'true';
    const isCardGatewayEnabled = isN1coEnabled || process.env.NEXT_PUBLIC_ENABLE_PIXELPAY === 'true';

    // Flujo guiado 1 paso activo a la vez (colapsa pasos previos para cero desplazamiento innecesario)
    const [activeStep, setActiveStep] = useState<'contact' | 'shipping' | 'payment'>('contact');
    const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

    const goToStep = useCallback((step: 'contact' | 'shipping' | 'payment', forceScroll = false) => {
        setActiveStep(step);
        const sectionIds = {
            contact: 'section-contacto',
            shipping: 'section-entrega',
            payment: 'section-pago',
        };
        // Esperar a que termine el colapso de 200ms y ajustar scroll SOLO si quedó fuera de vista
        setTimeout(() => {
            const el = document.getElementById(sectionIds[step]);
            if (!el) return;
            const rect = el.getBoundingClientRect();
            const outOfTop = rect.top < 84;
            const outOfBottom = rect.top > window.innerHeight * 0.65;
            if (forceScroll || outOfTop || outOfBottom) {
                const targetTop = Math.max(0, window.scrollY + rect.top - 96);
                window.scrollTo({ top: targetTop, behavior: 'smooth' });
            }
        }, 230);
    }, []);

    // 🏦 Cargar métodos de pago y cuentas bancarias dinámicas
    useEffect(() => {
        let isMounted = true;
        async function loadPaymentData() {
            try {
                const res = await fetch('/api/payment-methods', { cache: 'no-store' });
                if (res.ok && isMounted) {
                    const data = await res.json();
                    const filterMethods = (list: PaymentMethodConfig[]) =>
                        list.filter((m) => {
                            if (m.active === false) return false;
                            if (m.code === 'tarjeta' || m.type === 'tarjeta') {
                                return isCardGatewayEnabled;
                            }
                            return true;
                        }).sort((a, b) => (a.sort_order || 99) - (b.sort_order || 99));

                    if (Array.isArray(data)) {
                        setPaymentMethods(filterMethods(data));
                    } else if (data && typeof data === 'object') {
                        if (data.methods && Array.isArray(data.methods)) {
                            setPaymentMethods(filterMethods(data.methods));
                        }
                        if (data.bankAccounts && Array.isArray(data.bankAccounts)) {
                            setBankAccounts([...data.bankAccounts].sort((a, b) => (a.orden || 99) - (b.orden || 99)));
                        }
                    }
                }
            } catch {
                // Sin datos del admin no se inventan opciones: la sección de pago lo avisa
            } finally {
                if (isMounted) setPaymentsLoaded(true);
            }
        }
        loadPaymentData();
        return () => {
            isMounted = false;
        };
    }, [isCardGatewayEnabled]);

    // 🛡️ Idempotency key determinista basada en el contenido del carrito
    const idempotencyKey = useRef('');
    const checkoutTrackedRef = useRef(false);

    useEffect(() => {
        if (items.length > 0 && !checkoutTrackedRef.current) {
            checkoutTrackedRef.current = true;
            if (typeof window !== 'undefined' && window.trackEvent) {
                window.trackEvent('checkout_start', {
                    itemCount: items.length,
                    total,
                });
            }
        }
    }, [items.length, total]);

    useEffect(() => {
        const cartFingerprint = items
            .map((i) => `${i.id}:${i.variant_id || ''}:${i.size_id || ''}:${i.cantidad}:${i.dorsalNombre || ''}:${i.dorsalNumero || ''}`)
            .sort()
            .join('|');

        let hash = 5381;
        for (let i = 0; i < cartFingerprint.length; i++) {
            hash = ((hash << 5) + hash) + cartFingerprint.charCodeAt(i);
            hash = hash & hash;
        }

        const sessionId = typeof window !== 'undefined'
            ? sessionStorage.getItem('checkout_session') || crypto.randomUUID()
            : 'static-session';

        if (typeof window !== 'undefined') {
            sessionStorage.setItem('checkout_session', sessionId);
        }
        idempotencyKey.current = `${Math.abs(hash).toString(36)}-${sessionId}`;
    }, [items]);

    const shippingCost = calcShippingCost(formData.departamento, formData.municipio, policy);
    const discountAmount = discountState?.amount ?? 0;
    const discountedSubtotal = total - discountAmount;
    const orderTotal = discountedSubtotal + shippingCost;
    const anticipo = calcDeposit(orderTotal, policy);

    const selectedMethod = paymentMethods.find((m) => (m.code || m.id) === metodoPago);
    const isCardPayment = isCardGatewayEnabled && (metodoPago === 'tarjeta' || selectedMethod?.type === 'tarjeta');
    const chargeAmount = isCardPayment && paymentType === 'full' ? orderTotal : anticipo;

    const handleCardChange = useCallback((next: N1coCardFormData) => {
        setCardData(next);
        setCardErrors((prev) => (Object.keys(prev).length > 0 ? {} : prev));
    }, []);

    const finalizeN1coSuccess = useCallback((result: {
        order_id: string;
        order_number: string;
        total: number;
        deposit: number;
        shipping: number;
    }) => {
        const orderKey = String(result.order_id || result.order_number || '');
        if (orderKey) {
            trackPurchaseOnce(orderKey, {
                order_id: result.order_id,
                order_number: result.order_number,
                total: result.total,
                item_count: items.length,
                payment_method: 'tarjeta',
            });
        }

        setN1co3DSState(null);
        setIsFinalizing3DS(false);
        setCardData(INITIAL_N1CO_CARD_DATA);
        setOrderSuccess(true);
        clearCart();
        toastMsg.celebrate('¡Pago con tarjeta aprobado!');

        const query = new URLSearchParams({
            orderId: result.order_number || '',
            fullOrderId: result.order_id || '',
            metodo: 'tarjeta',
            status: 'success',
            nombre: formData.nombre,
            total: Number(result.total).toFixed(2),
            anticipo: Number(result.deposit).toFixed(2),
            envio: Number(result.shipping).toFixed(2),
            municipio: formData.municipio,
            departamento: formData.departamento,
        }).toString();

        router.push(`/checkout/done?${query}`);
    }, [clearCart, formData.departamento, formData.municipio, formData.nombre, items.length, router, toastMsg]);

    const handleN1co3DSSuccess = useCallback(async (authId: string) => {
        if (!n1co3DSState) return;
        setIsFinalizing3DS(true);
        try {
            const res = await fetch('/api/checkout/n1co/complete-3ds', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    challenge_token: n1co3DSState.challengeToken,
                    authentication_id: authId,
                }),
            });
            const result = await res.json();
            if (!res.ok || !result.success || result.status !== 'SUCCEEDED') {
                throw new Error(result.error || 'El banco no aprobó la transacción 3DS.');
            }
            finalizeN1coSuccess(result);
        } catch (err: unknown) {
            setN1co3DSState(null);
            setIsFinalizing3DS(false);
            toastMsg.error((err as Error).message || 'Error al completar el pago 3DS.');
        }
    }, [finalizeN1coSuccess, n1co3DSState, toastMsg]);

    const handleN1co3DSFailure = useCallback((message: string) => {
        setN1co3DSState(null);
        setIsFinalizing3DS(false);
        toastMsg.error(message || 'La verificación 3D Secure no se completó.');
    }, [toastMsg]);

    const handleN1co3DSCancel = useCallback(() => {
        setN1co3DSState(null);
        setIsFinalizing3DS(false);
        toastMsg.warning('Verificación cancelada. Puedes intentarlo nuevamente.');
    }, [toastMsg]);

    // Validación de secciones
    const isContactFilled = Boolean(
        formData.nombre.trim() &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.correo.trim()) &&
        formData.telefono.replace(/\D/g, '').length >= 8
    );

    const isShippingFilled = Boolean(
        formData.departamento &&
        formData.municipio &&
        formData.direccion.trim().length >= 5
    );

    const isFormValid = Boolean(
        formData.nombre.trim() &&
        formData.correo.trim() &&
        formData.telefono.trim() &&
        formData.direccion.trim() &&
        formData.departamento.trim() &&
        formData.municipio.trim() &&
        items.length > 0
    );

    const buildOrderPayload = (): CreateOrderPayload => {
        const itemsPayload = items.map((item) => {
            let personalizationType: 'none' | 'player' | 'custom' = 'none';
            let playerId: string | null = null;
            let customNumber: number | null = null;
            let customName: string | null = null;

            if (item.dorsalNumero || item.dorsalNombre) {
                if (item.player_id) {
                    personalizationType = 'player';
                    playerId = item.player_id;
                } else {
                    personalizationType = 'custom';
                    customNumber = item.dorsalNumero ? parseInt(item.dorsalNumero, 10) : null;
                    customName = item.dorsalNombre || null;
                }
            }

            return {
                product_id: item.id,
                variant_id: item.variant_id || null,
                size_id: item.size_id || null,
                patch_id: item.patch_id || null,
                quantity: item.cantidad,
                unit_price: item.precio,
                personalization_type: personalizationType,
                player_id: playerId,
                custom_number: customNumber,
                custom_name: customName,
            };
        });

        return {
            customer_name: formData.nombre,
            customer_email: formData.correo,
            customer_phone: BUSINESS_LOGIC.CONTACT.PHONE_PREFIX + formData.telefono.replace('-', ''),
            shipping_department: formData.departamento,
            shipping_municipality: formData.municipio,
            shipping_address: formData.direccion,
            payment_method: metodoPago,
            items: itemsPayload,
            ...(discountState ? { discount_code: discountCode.trim().toUpperCase() } : {}),
            _honey: formData.description,
            idempotency_key: idempotencyKey.current,
        };
    };

    const handleSubmit = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();

        if (submitLock.current || isSubmitting) return;

        if (items.length === 0) {
            toastMsg.error('Tu carrito está vacío');
            return;
        }

        // 🛡️ Honeypot bot protection
        if (formData.description) {
            console.warn('🤖 Bot detectado via honeypot');
            setOrderSuccess(true);
            clearCart();
            router.push('/checkout/done');
            return;
        }

        if (!validateForm(metodoPago, aceptoTerminos)) {
            if (!isContactFilled) {
                goToStep('contact');
            } else if (!isShippingFilled) {
                goToStep('shipping');
            } else {
                goToStep('payment');
            }
            return;
        }

        // Validar campos de tarjeta si el pago en línea está activo
        if (isCardPayment && isN1coEnabled) {
            const cErrors = validateN1coCardForm(cardData);
            if (Object.keys(cErrors).length > 0) {
                setCardErrors(cErrors);
                goToStep('payment');
                toastMsg.error('Verifica los datos de tu tarjeta antes de continuar');
                return;
            }
        }

        submitLock.current = true;
        setIsSubmitting(true);

        try {
            const orderPayload = buildOrderPayload();

            // 💳 Flujo de Pasarela de Pagos con Tarjeta (n1co EPay v3 con 3DS)
            if (isCardPayment && isN1coEnabled) {
                const parsedExp = parseCardExpiry(cardData.expiry);
                if (!parsedExp) {
                    throw new Error('Fecha de vencimiento de tarjeta inválida.');
                }

                const response = await fetch('/api/checkout/n1co/charge', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        orderPayload,
                        paymentType,
                        card: {
                            number: cardData.number.replace(/\D/g, ''),
                            cardHolder: cardData.cardHolder.trim(),
                            expirationMonth: parsedExp.month,
                            expirationYear: parsedExp.year,
                            cvv: cardData.cvv.replace(/\D/g, ''),
                        },
                    }),
                });

                const result = await response.json();

                if (!response.ok || !result.success) {
                    console.error('❌ Card payment error:', result);
                    throw new Error(result.error || 'No se pudo procesar el pago con tarjeta.');
                }

                if (result.status === 'SUCCEEDED') {
                    finalizeN1coSuccess(result);
                    return;
                }

                if (result.status === 'AUTHENTICATION_REQUIRED' && result.authentication?.url && result.challenge_token) {
                    setN1co3DSState({
                        challengeToken: result.challenge_token,
                        authenticationId: result.authentication.id,
                        authenticationUrl: result.authentication.url,
                    });
                    return;
                }

                throw new Error(result.error || 'Respuesta inesperada de la pasarela de pagos.');
            }

            // 💳 Flujo alternativo de Pasarela de Pagos (PixelPay Hosted)
            if (isCardPayment) {
                const response = await fetch('/api/checkout/pixelpay/initiate-session', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        orderPayload,
                        paymentType,
                    }),
                });

                const result = await response.json();

                if (!response.ok || !result.success || !result.redirect_url) {
                    console.error('❌ PixelPay Error Details:', result);
                    throw new Error(result.error || 'No se pudo iniciar el cobro con tarjeta vía PixelPay');
                }

                rememberCheckoutCustomerName(formData.nombre);
                setOrderSuccess(true);
                clearCart();
                toastMsg.celebrate('¡Conectando con PixelPay!');
                window.location.href = result.redirect_url;
                return;
            }

            const response = await fetch('/api/orders/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(orderPayload),
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                console.error('❌ Server Error Details:', result);
                throw new Error(result.details || result.error || 'Error desconocido al crear la orden');
            }

            const orderKey = String(result.order_id || result.order_number || '');
            if (orderKey) {
                trackPurchaseOnce(orderKey, {
                    order_id: result.order_id,
                    order_number: result.order_number,
                    total: result.total,
                    item_count: items.length,
                    payment_method: metodoPago,
                });
            }

            setOrderSuccess(true);
            clearCart();
            toastMsg.celebrate('¡Pedido registrado correctamente!');

            const query = new URLSearchParams({
                orderId: result.order_number || '',
                fullOrderId: result.order_id || '',
                metodo: metodoPago,
                nombre: formData.nombre,
                total: result.total.toFixed(2),
                anticipo: result.deposit.toFixed(2),
                envio: result.shipping.toFixed(2),
                municipio: formData.municipio,
                departamento: formData.departamento,
            }).toString();

            router.push(`/checkout/done?${query}`);
        } catch (error: unknown) {
            console.error('Checkout error:', error);
            toastMsg.error((error as Error).message || 'Error al procesar el pedido. Intenta nuevamente.');
        } finally {
            setIsSubmitting(false);
            submitLock.current = false;
        }
    };

    if (items.length === 0 && !orderSuccess) {
        return <EmptyCartState />;
    }

    return (
        <div className="min-h-dvh bg-[#07080a] text-white pt-20 sm:pt-24 pb-32 lg:pb-20 px-4 sm:px-6 relative overflow-hidden">
            {/* Ambient glow sutil */}
            <div className="absolute top-0 left-1/4 w-[600px] h-[500px] bg-primary/[0.04] blur-[150px] -z-10 pointer-events-none" />

            <div className="max-w-6xl mx-auto">
                {/* Barra superior limpia (sin píldoras con borde) */}
                <div className="flex items-center justify-between mb-5 sm:mb-7">
                    <button
                        type="button"
                        onClick={() => router.back()}
                        className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors group cursor-pointer active:scale-[0.98]"
                    >
                        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                        <span className="text-xs font-bold uppercase tracking-wider">Volver</span>
                    </button>

                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Checkout seguro</span>
                    </span>
                </div>

                {/* Header Principal */}
                <header className="mb-5 sm:mb-6">
                    <h1 className="text-xl sm:text-3xl font-black tracking-tight text-white">
                        Finalizar Pedido
                    </h1>
                    <p className="text-zinc-400 mt-1 text-xs sm:text-sm">
                        Completa los 3 pasos rápidos para confirmar tu compra.
                    </p>
                </header>

                {/* Resumen compacto desplegable arriba en móvil (Mobile-First: ver artículos y aplicar cupón sin bajar al fondo) */}
                <div className="lg:hidden mb-4">
                    <section className="rounded-2xl bg-[#0a0c10]/80 border border-white/[0.08] overflow-hidden relative before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent">
                        <button
                            type="button"
                            onClick={() => setMobileSummaryOpen((v) => !v)}
                            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
                        >
                            <span className="inline-flex items-center gap-2 text-xs font-bold text-zinc-200">
                                <ShoppingBag className="w-4 h-4 text-zinc-400" />
                                <span>
                                    {mobileSummaryOpen ? 'Ocultar resumen' : 'Ver resumen y cupón'} · {items.length}{' '}
                                    {items.length === 1 ? 'art.' : 'arts.'}
                                </span>
                                <ChevronDown
                                    className={`w-3.5 h-3.5 text-zinc-400 transition-transform ${
                                        mobileSummaryOpen ? 'rotate-180' : ''
                                    }`}
                                />
                            </span>
                            <span className="font-mono text-sm font-black text-white shrink-0">
                                L {orderTotal.toLocaleString('es-HN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                        </button>

                        <AnimatePresence initial={false}>
                            {mobileSummaryOpen && (
                                <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ duration: 0.2 }}
                                    className="overflow-hidden border-t border-white/[0.06]"
                                >
                                    <div className="p-4 space-y-3 text-xs">
                                        <div className="divide-y divide-white/[0.06]">
                                            {items.map((item, idx) => (
                                                <div key={idx} className="py-2 first:pt-0 flex items-baseline justify-between gap-2">
                                                    <span className="text-zinc-200 font-medium truncate">
                                                        {item.equipo} {item.talla ? `· ${item.talla}` : ''} ×{item.cantidad}
                                                    </span>
                                                    <span className="font-mono text-white shrink-0">
                                                        L {(item.precio * item.cantidad).toLocaleString('es-HN', { minimumFractionDigits: 2 })}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>

                                        {/* Cupón rápido móvil */}
                                        <div className="pt-2 border-t border-white/[0.06]">
                                            {!discountState ? (
                                                <div className="flex gap-2">
                                                    <input
                                                        value={discountCode}
                                                        onChange={(e) => {
                                                            setDiscountCode(e.target.value.toUpperCase());
                                                            setDiscountError(null);
                                                        }}
                                                        placeholder="CÓDIGO DE CUPÓN"
                                                        className="flex-1 px-3 py-2 rounded-xl bg-black/45 border border-white/[0.08] outline-none text-white font-mono text-xs uppercase"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => applyDiscount(formData.correo, items)}
                                                        disabled={discountLoading || !discountCode.trim()}
                                                        className={buttonClass('secondary', 'sm')}
                                                    >
                                                        {discountLoading ? '...' : 'Aplicar'}
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="flex items-center justify-between text-emerald-400 font-mono font-bold">
                                                    <span>{discountCode} (-{discountState.pct}%)</span>
                                                    <button
                                                        type="button"
                                                        onClick={removeDiscount}
                                                        className="text-zinc-400 hover:text-white text-xs font-sans font-semibold cursor-pointer"
                                                    >
                                                        Quitar
                                                    </button>
                                                </div>
                                            )}
                                            {discountError && (
                                                <p className="text-[11px] text-rose-400 mt-1">{discountError}</p>
                                            )}
                                        </div>

                                        <div className="pt-2 border-t border-white/[0.06] space-y-1 text-zinc-400">
                                            <div className="flex justify-between">
                                                <span>Envío</span>
                                                <span className="font-mono text-white">
                                                    {shippingCost === 0 ? 'Gratis' : `L ${shippingCost.toFixed(2)}`}
                                                </span>
                                            </div>
                                            <div className="flex justify-between font-bold text-white">
                                                <span>{isCardPayment && paymentType === 'full' ? 'Total hoy' : `Anticipo hoy (${policy.depositPercent}%)`}</span>
                                                <span className="font-mono">
                                                    L {chargeAmount.toLocaleString('es-HN', { minimumFractionDigits: 2 })}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </section>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-start">
                    {/* COLUMNA IZQUIERDA: FLUJO GUIADO DE 3 PASOS */}
                    <div className="lg:col-span-7 space-y-3.5">
                        {/* Paso 1: Contacto */}
                        <PersonalInfoSection
                            formData={formData}
                            errores={errores}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            isOpen={activeStep === 'contact'}
                            onToggle={() => setActiveStep((prev) => (prev === 'contact' ? 'shipping' : 'contact'))}
                            onContinue={() => goToStep('shipping')}
                        />

                        {/* Paso 2: Lugar de Entrega */}
                        <ShippingDetailsSection
                            formData={formData}
                            errores={errores}
                            uniqueDepartments={uniqueDepartments}
                            municipalities={municipalities}
                            onDepartmentChange={handleDepartmentChange}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            onDetectLocation={detectLocation}
                            isOpen={activeStep === 'shipping'}
                            onToggle={() => setActiveStep((prev) => (prev === 'shipping' ? 'payment' : 'shipping'))}
                            onContinue={() => goToStep('payment')}
                        />

                        {/* Paso 3: Método de Pago (expansión inline + términos en móvil) */}
                        <PaymentMethodSection
                            metodoPago={metodoPago}
                            setMetodoPago={setMetodoPago}
                            paymentMethods={paymentMethods}
                            paymentsLoaded={paymentsLoaded}
                            bankAccounts={bankAccounts}
                            paymentType={paymentType}
                            setPaymentType={setPaymentType}
                            depositAmount={anticipo}
                            fullAmount={orderTotal}
                            cardData={cardData}
                            onCardChange={handleCardChange}
                            cardErrors={cardErrors}
                            isSubmitting={isSubmitting}
                            aceptoTerminos={aceptoTerminos}
                            setAceptoTerminos={setAceptoTerminos}
                            isOpen={activeStep === 'payment'}
                            onToggle={() => setActiveStep('payment')}
                        />
                    </div>

                    {/* COLUMNA DERECHA: RESUMEN LATERAL (DESKTOP) */}
                    <div className="hidden lg:block lg:col-span-5">
                        <OrderSummarySidebar
                            items={items}
                            total={total}
                            shippingCost={shippingCost}
                            discountState={discountState}
                            discountCode={discountCode}
                            discountLoading={discountLoading}
                            discountError={discountError}
                            setDiscountCode={setDiscountCode}
                            setDiscountError={setDiscountError}
                            applyDiscount={() => applyDiscount(formData.correo, items)}
                            removeDiscount={removeDiscount}
                            formData={formData}
                            metodoPago={metodoPago}
                            aceptoTerminos={aceptoTerminos}
                            setAceptoTerminos={setAceptoTerminos}
                            isFormValid={isFormValid}
                            isSubmitting={isSubmitting}
                            orderPayload={buildOrderPayload()}
                            handleSubmit={handleSubmit}
                            paymentType={paymentType}
                            setPaymentType={setPaymentType}
                            paymentMethods={paymentMethods}
                        />
                    </div>
                </div>
            </div>

            {/* 📱 BARRA INFERIOR FIJA PARA MÓVILES */}
            <MobileCheckoutBar
                total={total}
                anticipo={anticipo}
                chargeAmount={chargeAmount}
                paymentType={paymentType}
                isCard={isCardPayment}
                isSubmitting={isSubmitting}
                isFormValid={isFormValid}
                metodoPago={metodoPago}
                aceptoTerminos={aceptoTerminos}
                onSubmit={handleSubmit}
                items={items}
                shippingCost={shippingCost}
                discountAmount={discountAmount}
            />
            {/* 🔐 Modal de Autenticación 3D Secure (n1co) */}
            <N1co3DSModal
                isOpen={Boolean(n1co3DSState)}
                authenticationUrl={n1co3DSState?.authenticationUrl ?? null}
                authenticationId={n1co3DSState?.authenticationId ?? null}
                isFinalizing={isFinalizing3DS}
                onSuccess={handleN1co3DSSuccess}
                onFailure={handleN1co3DSFailure}
                onCancel={handleN1co3DSCancel}
            />
        </div>
    );
}
