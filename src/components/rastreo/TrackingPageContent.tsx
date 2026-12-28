"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { m as motion, AnimatePresence, useReducedMotion } from "@/lib/motion";
import { AlertCircle, Search, ArrowLeft } from "lucide-react";
import type { HelpItem } from "@/lib/config/helpCenter";
import { INFO_ROUTES } from "@/lib/config/routes";
import type { TrackingOrder } from "@/components/rastreo/TrackingTypes";
import TrackingSearchBar from "@/components/rastreo/TrackingSearchBar";
import TrackingHeroStatus from "@/components/rastreo/TrackingHeroStatus";
import TrackingTimeline from "@/components/rastreo/TrackingTimeline";
import TrackingOrderItems from "@/components/rastreo/TrackingOrderItems";
import TrackingBillingCard from "@/components/rastreo/TrackingBillingCard";
import TrackingInfoGuide from "@/components/rastreo/TrackingInfoGuide";

function TrackingContent({ helpItems }: { helpItems: HelpItem[] }) {
    const searchParams = useSearchParams();
    const prefersReducedMotion = useReducedMotion();

    const [orderId, setOrderId] = useState(searchParams.get("order") || "");
    const [loading, setLoading] = useState(false);
    const [orderData, setOrderData] = useState<TrackingOrder | null>(null);
    const [error, setError] = useState("");
    const [showInlineSearch, setShowInlineSearch] = useState(false);

    const fetchOrder = useCallback(async (id: string) => {
        const cleanId = id.trim().replace(/^#/, "");
        if (!cleanId) return;

        setLoading(true);
        setError("");

        try {
            const res = await fetch(`/api/orders/track?id=${encodeURIComponent(cleanId)}`);
            const data = await res.json();

            if (data.success && data.order) {
                setOrderData(data.order);
                setShowInlineSearch(false);
                if (typeof window !== "undefined") {
                    const url = new URL(window.location.href);
                    url.searchParams.set("order", cleanId);
                    window.history.replaceState({}, "", url.toString());
                }
            } else {
                setOrderData(null);
                setError(data.error || "No encontramos ningún pedido con ese identificador.");
            }
        } catch {
            setOrderData(null);
            setError("Ocurrió un error al consultar el servidor. Por favor intenta de nuevo.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const urlOrderId = searchParams.get("order");
        if (urlOrderId) {
            setOrderId(urlOrderId);
            fetchOrder(urlOrderId);
        }
    }, [searchParams, fetchOrder]);

    const handleReset = () => {
        setOrderId("");
        setOrderData(null);
        setError("");
        setShowInlineSearch(false);
        if (typeof window !== "undefined") {
            const url = new URL(window.location.href);
            url.searchParams.delete("order");
            window.history.replaceState({}, "", url.toString());
        }
    };

    return (
        <div className="max-w-6xl mx-auto relative z-10">
            {/* MODO BÚSQUEDA (sin pedido cargado aún): Header Protagonista + Buscador */}
            {!orderData && (
                <>
                    <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-9">
                        <p className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-primary mb-2.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                            <span>Seguimiento por etapas</span>
                        </p>

                        <h1 className="text-2xl sm:text-4xl md:text-5xl font-black text-white tracking-tight uppercase leading-tight">
                            Rastreo de <span className="text-primary">Pedido</span>
                        </h1>

                        <p className="text-white/60 text-xs sm:text-sm md:text-base mt-2 leading-relaxed">
                            Consulta el avance de tu camiseta en cada etapa: anticipo, confección, vuelo a Honduras y entrega final.
                        </p>
                    </div>

                    <TrackingSearchBar
                        orderId={orderId}
                        setOrderId={setOrderId}
                        onSearch={fetchOrder}
                        loading={loading}
                    />
                    <p className="mt-4 text-center text-sm text-neutral-400">
                        ¿No tenés el código?{" "}
                        <Link href={INFO_ROUTES.orders} className="font-semibold text-white underline decoration-white/40 underline-offset-4">
                            Entrá a tus pedidos con tu correo
                        </Link>
                    </p>
                </>
            )}

            {/* Alerta de Error */}
            <AnimatePresence mode="wait">
                {error && (
                    <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        className="max-w-xl mx-auto mt-5 bg-red-500/10 border border-red-500/25 rounded-2xl p-4 text-center text-red-400 flex flex-col items-center gap-2 backdrop-blur-md"
                    >
                        <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
                        <p className="text-xs sm:text-sm font-bold text-white">{error}</p>
                        <p className="text-xs text-white/55">
                            Verifica los 8 caracteres iniciales o el código completo que recibiste por correo.
                        </p>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* MODO RESULTADO (Mobile-First Above-the-Fold: estado visible de inmediato sin scroll) */}
            <AnimatePresence mode="wait">
                {orderData && (
                    <motion.div
                        key={orderData.id}
                        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
                        animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                        exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
                        transition={
                            prefersReducedMotion
                                ? { duration: 0.18 }
                                : { type: "spring", bounce: 0, duration: 0.4 }
                        }
                        className="space-y-4 sm:space-y-6"
                    >
                        {/* Barra superior compacta de 1 línea */}
                        <div className="flex items-center justify-between gap-2">
                            <button
                                type="button"
                                onClick={handleReset}
                                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-white/60 hover:text-white active:scale-95 transition-all py-1"
                            >
                                <ArrowLeft className="w-4 h-4" />
                                <span>Otro pedido</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setShowInlineSearch((v) => !v)}
                                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-white/60 hover:text-white active:scale-95 transition-all py-1"
                            >
                                <Search className="w-3.5 h-3.5 text-primary" />
                                <span>{showInlineSearch ? "Cerrar buscador" : "Buscar otro ID"}</span>
                            </button>
                        </div>

                        {/* Buscador desplegable bajo demanda */}
                        <AnimatePresence>
                            {showInlineSearch && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: "auto" }}
                                    exit={{ opacity: 0, height: 0 }}
                                    className="overflow-hidden"
                                >
                                    <div className="pb-2">
                                        <TrackingSearchBar
                                            orderId={orderId}
                                            setOrderId={setOrderId}
                                            onSearch={fetchOrder}
                                            loading={loading}
                                        />
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* 1. Marcador Hero Protagonista (Above-the-fold inmediato en móvil) */}
                        <TrackingHeroStatus order={orderData} />

                        {/* Grid Mobile-First → Desktop 7/5 Bento (100% position: relative)
                            Móvil:   Prendas → Estado de Cuenta → Bitácora
                            Desktop: Izquierda (7 cols) Bitácora | Derecha (5 cols) Prendas + Cuenta */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
                            {/* Móvil primero (order-1) · Desktop derecha (5 cols) */}
                            <div className="order-1 lg:order-2 lg:col-span-5 space-y-4 sm:space-y-6">
                                <TrackingOrderItems items={orderData.items} />
                                <TrackingBillingCard
                                    billing={orderData.billing}
                                    orderId={orderData.id}
                                    heroHasPaymentCta={
                                        !orderData.status.code?.toLowerCase().includes("cancel") &&
                                        (orderData.billing?.remaining ?? 0) > 0.01 &&
                                        ["pending_payment_50", "pending_second_payment", "ready_for_delivery"].includes(
                                            (orderData.status.code || "").toLowerCase()
                                        )
                                    }
                                />
                            </div>

                            {/* Móvil debajo (order-2) · Desktop izquierda (7 cols) */}
                            <div className="order-2 lg:order-1 lg:col-span-7">
                                <TrackingTimeline
                                    history={orderData.history}
                                    currentStatus={orderData.status}
                                    location={orderData.location}
                                />
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Guía Informativa (cuando aún no hay pedido cargado) */}
            {!orderData && !loading && <TrackingInfoGuide helpItems={helpItems} />}
        </div>
    );
}

export default function TrackingPageContent({ helpItems }: { helpItems: HelpItem[] }) {
    return (
        <div
            style={{ paddingTop: "calc(var(--header-height, 4.5rem) + 1.25rem)" }}
            className="min-h-dvh bg-[#07080a] text-white relative overflow-hidden pb-24 md:pb-28 px-3.5 sm:px-6"
        >
            {/* Hairline specular superior */}
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />

            {/* Resplandor ambiental sutil */}
            <div
                className="absolute top-10 left-1/2 -translate-x-1/2 w-full max-w-4xl h-[380px] bg-primary/10 blur-[130px] rounded-full pointer-events-none"
                aria-hidden="true"
            />

            <Suspense
                fallback={
                    <div className="max-w-6xl mx-auto text-center py-24 text-white/50 text-sm">
                        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                        <p>Cargando seguimiento...</p>
                    </div>
                }
            >
                <TrackingContent helpItems={helpItems} />
            </Suspense>
        </div>
    );
}
