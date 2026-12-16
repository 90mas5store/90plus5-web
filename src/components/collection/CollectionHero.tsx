"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { SpecialBanner } from "@/lib/types";

interface CollectionHeroProps {
    banner: SpecialBanner;
    totalProducts: number;
    onExploreClick?: () => void;
}

export default function CollectionHero({ banner, totalProducts, onExploreClick }: CollectionHeroProps) {
    const [canLoadVideo, setCanLoadVideo] = useState(false);
    const [videoFailed, setVideoFailed] = useState(false);

    useEffect(() => {
        if (typeof window !== "undefined" && window.innerWidth >= 768) {
            const timer = setTimeout(() => setCanLoadVideo(true), 600);
            return () => clearTimeout(timer);
        }
    }, []);

    const posMobile = banner.image_position_mobile || "50% 20%";
    const posDesktop = banner.image_position_desktop || "50% 50%";

    return (
        <section
            aria-label={`Catálogo de Colección ${banner.title}`}
            className="relative w-full overflow-hidden bg-[#07080a] h-[78vh] min-h-[500px] max-h-[700px] sm:h-auto sm:min-h-[480px] md:min-h-[520px] lg:min-h-[560px] flex items-end justify-center border-b border-white/[0.08]"
            style={{
                // @ts-expect-error CSS variable for responsive objectPosition
                "--hero-pos-mob": posMobile,
                "--hero-pos-desk": posDesktop,
            }}
        >
            {/* 🌟 Specular Top-Edge Hairline (Bisel de luz física superior - Apple Design) */}
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none z-30" />

            {/* 🧭 Navegación Superior / Breadcrumb Diferenciado de Catálogo */}
            <div className="absolute top-3.5 left-3.5 sm:top-5 sm:left-6 z-30 flex items-center gap-2">
                <Link
                    href="/"
                    className="inline-flex items-center px-3 py-1.5 rounded-full bg-black/45 hover:bg-black/70 border border-white/15 border-t-white/25 text-white/90 hover:text-white text-xs font-semibold backdrop-blur-md transition-all active:scale-95"
                >
                    ← Inicio
                </Link>
                <Link
                    href="/catalogo"
                    className="inline-flex items-center px-3 py-1.5 rounded-full bg-black/45 hover:bg-black/70 border border-white/15 border-t-white/25 text-white/90 hover:text-white text-xs font-semibold backdrop-blur-md transition-all active:scale-95"
                >
                    Catálogo completo
                </Link>
            </div>

            {/* ================= FONDO MULTIMEDIA EDGE-TO-EDGE ================= */}
            <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
                {/* Capa Principal Zoom-to-Fill (Video o Imagen completa edge-to-edge) */}
                {banner.background_video_url && canLoadVideo && !videoFailed ? (
                    <video
                        key={`hero-video-${banner.id}`}
                        src={banner.background_video_url}
                        autoPlay
                        loop
                        muted
                        playsInline
                        preload="none"
                        poster={banner.background_image_url || undefined}
                        className="w-full h-full min-w-full min-h-full object-cover opacity-90 brightness-[0.92] contrast-105 scale-[1.03] [object-position:var(--hero-pos-mob)] md:[object-position:var(--hero-pos-desk)]"
                        style={{ objectFit: "cover" }}
                        onError={() => setVideoFailed(true)}
                    />
                ) : banner.background_image_url ? (
                    <Image
                        src={banner.background_image_url}
                        alt={banner.title}
                        fill
                        priority
                        sizes="100vw"
                        className="min-w-full min-h-full object-cover opacity-90 sm:opacity-95 brightness-[0.94] contrast-[1.04] scale-[1.04] sm:scale-[1.02] transition-transform duration-700 [object-position:var(--hero-pos-mob)] md:[object-position:var(--hero-pos-desk)]"
                        style={{ objectFit: "cover" }}
                    />
                ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#121319] via-[#090a0e] to-black" />
                )}

                {/* 3. Viñetas Direccionales Apple: degradado inferior para alojar la consola horizontal */}
                <div className="absolute bottom-0 inset-x-0 h-[65%] bg-gradient-to-t from-[#07080a] via-[#07080a]/85 to-transparent pointer-events-none z-20" />
                <div className="absolute top-0 inset-x-0 h-20 bg-gradient-to-b from-[#07080a]/60 to-transparent pointer-events-none z-20" />
            </div>

            {/* ================= CONSOLA HORIZONTAL DE CATÁLOGO (Diferenciación del Home) ================= */}
            <div className="relative z-20 max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pb-5 sm:pb-8 pt-20 w-full">
                <div className="w-full rounded-card bg-black/45 md:bg-black/40 border border-white/15 md:border-white/10 border-t-white/30 md:border-t-white/20 backdrop-blur-xl backdrop-saturate-150 shadow-raised p-4 sm:p-6 md:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5 sm:gap-6">

                    {/* LADO IZQUIERDO: Logo, título y subtítulo (la etiqueta de campaña va en línea, no encima) */}
                    <div className="max-w-2xl flex flex-col items-start text-left">
                        {/* Título de la Colección con Logo */}
                        <div className="flex items-center gap-3 sm:gap-4 mb-2">
                            {banner.logo_url && (
                                <div className="relative h-11 w-10 sm:h-14 sm:w-14 shrink-0 drop-shadow-md">
                                    <Image
                                        src={banner.logo_url}
                                        alt=""
                                        fill
                                        sizes="56px"
                                        className="object-contain"
                                    />
                                </div>
                            )}
                            <h1 className="text-2xl sm:text-4xl md:text-5xl font-black text-white uppercase tracking-tight leading-[1.05] drop-shadow-md">
                                {banner.title}
                            </h1>
                        </div>

                        {/* Subtítulo */}
                        {(banner.badge_primary_text || banner.subtitle) && (
                            <p className="text-xs sm:text-sm md:text-base text-white/85 font-normal leading-relaxed line-clamp-2 md:line-clamp-none">
                                {banner.badge_primary_text && (
                                    <span className="font-bold text-white">{banner.badge_primary_text} · </span>
                                )}
                                {banner.subtitle}
                            </p>
                        )}
                    </div>

                    {/* LADO DERECHO (Desktop) / INFERIOR: Botón de exploración directa y garantías */}
                    <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-white/10">
                        {/* Botón de Salto Directo a las 4 prendas por fila */}
                        <button
                            onClick={onExploreClick}
                            className="inline-flex items-center justify-center px-5 sm:px-7 py-3 rounded-control bg-white text-black font-extrabold text-xs sm:text-sm hover:bg-neutral-100 transition-all active:scale-95 text-center cursor-pointer"
                        >
                            {totalProducts === 0
                                ? "Ver la colección"
                                : totalProducts === 1
                                    ? "Ver la prenda"
                                    : `Ver las ${totalProducts} prendas`} ↓
                        </button>

                        {/* Especificaciones en texto */}
                        <p className="text-center lg:text-right text-[10.5px] sm:text-xs text-white/80">
                            Versión Jugador & Fan · Dorsal oficial
                        </p>
                    </div>
                </div>
            </div>
        </section>
    );
}
