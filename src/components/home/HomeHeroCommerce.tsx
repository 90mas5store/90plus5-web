"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { m as motion, AnimatePresence } from "@/lib/motion";
import { SpecialBanner } from "@/lib/types";
import { usePrefersReducedMotion } from "@/hooks/useOptimization";
import { HeroShowcaseSettings, DEFAULT_HERO_SETTINGS } from "@/lib/heroSettings";
import { buttonClass } from "@/lib/ui/button";
import { useOrderPolicy } from '@/context/OrderPolicyContext';
import { buildValueProposition } from '@/lib/config/orderPolicy';

export interface UnifiedHeroSlide {
    id: string;
    title: string;
    subtitle: string;
    linkUrl: string;
    buttonText: string;
    backgroundImageUrl?: string;
    backgroundVideoUrl?: string;
    logoUrl?: string;
    decorationImageUrl?: string;
    badgePrimaryText?: string;
    imagePositionDesktop?: string;
    imagePositionMobile?: string;
    isMainHero?: boolean;
}

interface HomeHeroCommerceProps {
    specialBanners?: SpecialBanner[];
    banners?: Record<string, unknown>[];
    heroSettings?: HeroShowcaseSettings;
}

export default function HomeHeroCommerce({
    specialBanners = [],
    banners = [],
    heroSettings = DEFAULT_HERO_SETTINGS,
}: HomeHeroCommerceProps) {
    const valueProposition = buildValueProposition(useOrderPolicy());
    const prefersReducedMotion = usePrefersReducedMotion();
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isHovered, setIsHovered] = useState(false);
    const [videoFailedMap, setVideoFailedMap] = useState<Record<string, boolean>>({});
    const [canLoadVideo, setCanLoadVideo] = useState(false);

    useEffect(() => {
        if (typeof window !== "undefined" && window.innerWidth >= 768) {
            const timer = setTimeout(() => setCanLoadVideo(true), 800);
            return () => clearTimeout(timer);
        }
    }, []);

    // Construcción de slides: Banners especiales activos configurados en el Admin
    // Si no hay ninguno activo, se usa el fallback de la tienda por defecto
    const slides: UnifiedHeroSlide[] = useMemo(() => {
        const activeSpecial = (specialBanners || []).filter((sb) => sb.active !== false);

        // 1. Si hay banners especiales activos creados por el admin, renderizar exclusivamente esos
        if (activeSpecial.length > 0) {
            return activeSpecial.map((sb, index) => {
                const isFirst = index === 0;
                return {
                    id: sb.id,
                    title: sb.title || (isFirst ? "CAMISETAS DE FÚTBOL" : "COLECCIÓN ESPECIAL"),
                    subtitle: sb.subtitle || (isFirst ? valueProposition : "Versión jugador y aficionado, por encargo."),
                    linkUrl: sb.link_url && sb.link_url !== "/catalogo"
                        ? sb.link_url
                        : (sb.slug && sb.slug !== "hero-principal" ? `/coleccion/${sb.slug}` : "/catalogo"),
                    buttonText: sb.button_text || (isFirst ? "Comprar Ahora" : "Ver Colección"),
                    backgroundImageUrl: sb.background_image_url || undefined,
                    backgroundVideoUrl: sb.background_video_url || undefined,
                    logoUrl: sb.logo_url || undefined,
                    decorationImageUrl: sb.decoration_image_url || undefined,
                    badgePrimaryText: sb.badge_primary_text || (isFirst ? "Nueva Temporada" : "Colección"),
                    imagePositionDesktop: sb.image_position_desktop || "50% 50%",
                    imagePositionMobile: sb.image_position_mobile || "50% 50%",
                    isMainHero: isFirst || sb.slug === "hero-principal",
                };
            });
        }

        // 2. Fallback de banners estándar si existieran
        if (banners && banners.length > 0) {
            return banners.map((b: any) => ({
                id: b.id || `banner-${b.sort_order || 0}`,
                title: b.title || "NUEVOS INGRESOS",
                subtitle: b.description || "Envíos a todo Honduras.",
                linkUrl: b.link_url || "/catalogo",
                buttonText: b.button_text || "Explorar Tienda",
                backgroundImageUrl: b.image_url || undefined,
                backgroundVideoUrl: b.video_url || undefined,
                badgePrimaryText: "Novedades",
                imagePositionDesktop: b.image_position_desktop || "50% 40%",
                imagePositionMobile: b.image_position_mobile || "50% 50%",
            }));
        }

        // 3. Fallback de emergencia solo si no hay ningún banner configurado en la BD
        return [
            {
                id: "main-store-hero",
                title: "CAMISETAS DE FÚTBOL",
                subtitle: valueProposition,
                linkUrl: "/catalogo",
                buttonText: "Comprar Ahora",
                badgePrimaryText: "Nueva Temporada",
                backgroundImageUrl: "/heroes/home.jpg",
                isMainHero: true,
            },
        ];
    }, [specialBanners, banners, valueProposition]);

    const hasMultiple = slides.length > 1;

    // Auto-rotación del carrusel (7 segundos)
    useEffect(() => {
        if (!hasMultiple || isHovered) return;
        const interval = setInterval(() => {
            setCurrentIndex((prev) => (prev + 1) % slides.length);
        }, 7000);
        return () => clearInterval(interval);
    }, [hasMultiple, isHovered, slides.length]);

    const handlePrev = useCallback(() => {
        setCurrentIndex((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
    }, [slides.length]);

    const handleNext = useCallback(() => {
        setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, [slides.length]);

    const currentSlide = slides[currentIndex] || slides[0];
    const isVideoFailed = currentSlide.id ? !!videoFailedMap[currentSlide.id] : false;

    const posMobile = currentSlide.imagePositionMobile || "50% 20%";
    const posDesktop = currentSlide.imagePositionDesktop || "50% 50%";

    return (
        <section
            aria-label="Escaparate principal"
            className="relative w-full overflow-hidden bg-[#07080a] h-[82vh] min-h-[520px] max-h-[720px] sm:h-auto sm:min-h-[480px] md:min-h-[520px] lg:min-h-[560px] flex items-end md:items-center justify-center border-b border-white/[0.08]"
            style={{
                // @ts-expect-error CSS variable for responsive objectPosition
                "--hero-pos-mob": posMobile,
                "--hero-pos-desk": posDesktop,
            }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            {/* CHIP FLOTANTE ESTILO APPLE EN MÓVIL: Da estatus de producto oficial sin tapar la foto */}
            <div className="md:hidden absolute top-3.5 right-3.5 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/45 border border-white/15 backdrop-blur-md text-[10px] text-white/90 pointer-events-none">
                {heroSettings.showSpecs && heroSettings.specsVersion ? (
                    <span className="text-[#FFD700] font-bold">{heroSettings.specsVersion}</span>
                ) : heroSettings.showQuickTag && heroSettings.quickTagBadge ? (
                    <>
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        <span className="font-semibold">{heroSettings.quickTagBadge}</span>
                    </>
                ) : (
                    <span className="text-white/80 font-medium">Por encargo</span>
                )}
            </div>

            {/* FONDO MULTIMEDIA CON CAPA CROSSFADE Y CLARIDAD APPLE */}
            <AnimatePresence mode="sync" initial={false}>
                <motion.div
                    key={`bg-${currentSlide.id}`}
                    initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 1.04 }}
                    animate={{
                        opacity: 1,
                        scale: isHovered && !prefersReducedMotion ? 1.05 : (prefersReducedMotion ? 1 : 1.03),
                    }}
                    exit={{ opacity: 0 }}
                    transition={{
                        duration: 0.5,
                        ease: [0.16, 1, 0.3, 1],
                    }}
                    className="absolute inset-0 z-0 pointer-events-none transition-transform duration-700 ease-out overflow-hidden"
                >
                    {/* CAPA PRINCIPAL EN ZOOM-TO-FILL: Rellena el 100% del espacio sin importar el tamaño o proporción del archivo */}
                    {currentSlide.backgroundVideoUrl && canLoadVideo && !isVideoFailed ? (
                        <video
                            src={currentSlide.backgroundVideoUrl}
                            autoPlay
                            loop
                            muted
                            playsInline
                            preload="none"
                            poster={currentSlide.backgroundImageUrl}
                            className="w-full h-full min-w-full min-h-full object-cover opacity-85 brightness-[0.92] contrast-105 scale-[1.04] sm:scale-[1.03] [object-position:var(--hero-pos-mob)] md:[object-position:var(--hero-pos-desk)]"
                            style={{ objectFit: "cover" }}
                            onError={() => setVideoFailedMap((prev) => ({ ...prev, [currentSlide.id]: true }))}
                        />
                    ) : currentSlide.backgroundImageUrl ? (
                        <Image
                            src={currentSlide.backgroundImageUrl}
                            alt={currentSlide.title}
                            fill
                            priority
                            sizes="100vw"
                            className="min-w-full min-h-full object-cover opacity-90 sm:opacity-95 brightness-[0.94] contrast-[1.04] scale-[1.06] sm:scale-[1.03] transition-transform duration-700 [object-position:var(--hero-pos-mob)] md:[object-position:var(--hero-pos-desk)]"
                            style={{ objectFit: "cover" }}
                        />
                    ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#121319] via-[#090a0e] to-black" />
                    )}

                    {/* VIÑETA DIRECCIONAL APPLE: Protege la legibilidad de la cápsula sin oscurecer innecesariamente el lienzo */}
                    <div className="absolute bottom-0 inset-x-0 h-[56%] bg-gradient-to-t from-[#07080a] via-[#07080a]/75 to-transparent md:hidden pointer-events-none z-20" />
                    <div className="hidden md:block absolute inset-0 bg-gradient-to-r from-[#07080a]/80 via-[#07080a]/40 to-transparent w-1/2 pointer-events-none z-20" />
                    <div className="absolute top-0 inset-x-0 h-16 bg-gradient-to-b from-[#07080a]/40 to-transparent pointer-events-none z-20" />
                </motion.div>
            </AnimatePresence>

            {/* CONTENIDO EDITORIAL */}
            <div className="relative z-10 max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pb-10 pt-4 sm:py-12 md:py-14 w-full flex flex-col md:flex-row items-center justify-between gap-4 md:gap-10">
                
                {/* COLUMNA IZQUIERDA: CÁPSULA TRANSLÚCIDA APPLE PARA TEXTO Y ACCIONES */}
                <div className="w-full md:max-w-xl lg:max-w-2xl flex flex-col items-start text-left p-3.5 sm:p-6 md:p-8 rounded-card bg-black/45 md:bg-black/40 border border-white/15 md:border-white/10 border-t-white/30 md:border-t-white/20 backdrop-blur-xl backdrop-saturate-150 shadow-raised">
                    
                    {/* TÍTULO (la etiqueta de campaña va como contexto en línea, no como kicker encima) */}
                    <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                            key={`title-${currentSlide.id}`}
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.35 }}
                            className="flex flex-col gap-1.5 sm:gap-3"
                        >
                            <div className="flex items-center gap-2 sm:gap-3">
                                {currentSlide.logoUrl && (
                                    <div className="relative h-8 w-8 sm:h-14 sm:w-14 shrink-0 drop-shadow-md">
                                        <Image
                                            src={currentSlide.logoUrl}
                                            alt=""
                                            fill
                                            sizes="56px"
                                            className="object-contain"
                                        />
                                    </div>
                                )}
                                <h2 className="text-xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-white uppercase tracking-tight leading-[1.08]">
                                    {currentSlide.title}
                                </h2>
                            </div>

                            <p className="text-[11.5px] sm:text-sm md:text-base text-white/85 font-normal leading-snug sm:leading-relaxed max-w-xl text-balance line-clamp-4 md:line-clamp-none">
                                {currentSlide.badgePrimaryText && (
                                    <span className="font-bold text-white">{currentSlide.badgePrimaryText} · </span>
                                )}
                                {currentSlide.subtitle}
                            </p>
                        </motion.div>
                    </AnimatePresence>

                    {/* BOTONES DE COMPRA Y CATÁLOGO */}
                    <div className="flex flex-row items-center gap-2 sm:gap-4 mt-3 sm:mt-7 w-full sm:w-auto">
                        <Link
                            href={currentSlide.linkUrl}
                            className={buttonClass('primary', 'md', 'flex-1 sm:flex-initial')}
                        >
                            <span className="truncate">{currentSlide.buttonText} →</span>
                        </Link>

                        {heroSettings.showSecondaryButton && (
                            <Link
                                href={heroSettings.secondaryButtonUrl || "/catalogo"}
                                className={buttonClass('secondary', 'md', 'flex-1 sm:flex-initial')}
                            >
                                <span className="truncate">{heroSettings.secondaryButtonText || "Ver Catálogo"}</span>
                            </Link>
                        )}
                    </div>

                    {/* CONFIANZA */}
                    {heroSettings.showTrustNotice && heroSettings.trustNotice && (
                        <div className="flex items-center gap-2 mt-2.5 sm:mt-4 pt-2.5 sm:pt-4 border-t border-white/10 text-white/80 text-[10px] sm:text-xs font-medium w-full">
                            <span className="truncate">{heroSettings.trustNotice}</span>
                        </div>
                    )}
                </div>

                {/* COLUMNA DERECHA: SHOWCASE INTERACTIVO / FUNCIÓN ÚTIL SOBRE LA IMAGEN */}
                <div className="hidden md:flex flex-col items-end gap-3 self-end shrink-0 z-10">
                    {/* Si tiene elemento decorativo 3D */}
                    {currentSlide.decorationImageUrl ? (
                        <motion.div
                            key={`decor-${currentSlide.id}`}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            transition={{ duration: 0.3 }}
                            className="relative w-44 h-44 sm:w-56 sm:h-56 md:w-72 md:h-72 lg:w-80 lg:h-80 shrink-0 pointer-events-none flex items-center justify-center"
                        >
                            <div className="relative w-full h-full">
                                <Image
                                    src={currentSlide.decorationImageUrl}
                                    alt="Elemento decorativo 90+5"
                                    fill
                                    sizes="320px"
                                    className="object-contain drop-shadow-[0_6px_16px_rgba(0,0,0,0.6)]"
                                />
                            </div>
                        </motion.div>
                    ) : (
                        /* Píldora interactiva estilo Apple Vision / Quick View: Da utilidad directa a la imagen */
                        heroSettings.showQuickTag && (
                            <div className="flex flex-col items-end gap-1.5">
                                {heroSettings.quickTagBadge && (
                                    <span className="text-[11px] font-semibold text-white/80">{heroSettings.quickTagBadge}</span>
                                )}
                                <Link href={currentSlide.linkUrl} className={buttonClass('secondary')}>
                                    {heroSettings.quickTagAction || currentSlide.buttonText} →
                                </Link>
                            </div>
                        )
                    )}

                    {/* Especificaciones visuales de la prenda visible */}
                    {heroSettings.showSpecs && (heroSettings.specsSizes || heroSettings.specsVersion) && (
                        <div className="flex items-center gap-2 px-3 py-1.5 rounded-tag bg-black/45 border border-white/10 border-t-white/20 backdrop-blur-md text-[11px] text-white/90 font-medium select-none">
                            {heroSettings.specsSizes && <span>{heroSettings.specsSizes}</span>}
                            {heroSettings.specsSizes && heroSettings.specsVersion && (
                                <span className="text-white/60">•</span>
                            )}
                            {heroSettings.specsVersion && (
                                <span className="text-[#FFD700] font-bold">{heroSettings.specsVersion}</span>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* CONTROLES DEL CARRUSEL */}
            {hasMultiple && (
                <>
                    <button
                        onClick={handlePrev}
                        aria-label="Hero anterior"
                        className="hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/45 hover:bg-black/70 border border-white/15 text-white items-center justify-center backdrop-blur-md transition-all active:scale-90"
                    >
                        <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                        onClick={handleNext}
                        aria-label="Hero siguiente"
                        className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/45 hover:bg-black/70 border border-white/15 text-white items-center justify-center backdrop-blur-md transition-all active:scale-90"
                    >
                        <ChevronRight className="w-5 h-5" />
                    </button>

                    {/* Indicadores de diapositiva */}
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/40 backdrop-blur-md border border-white/10">
                        {slides.map((s, idx) => (
                            <button
                                key={s.id}
                                onClick={() => setCurrentIndex(idx)}
                                aria-label={`Slide ${idx + 1}`}
                                className={`transition-all duration-300 rounded-full ${
                                    idx === currentIndex
                                        ? "w-6 h-1.5 bg-white shadow-sm"
                                        : "w-1.5 h-1.5 bg-white/30 hover:bg-white/60"
                                }`}
                            />
                        ))}
                    </div>
                </>
            )}
        </section>
    );
}
