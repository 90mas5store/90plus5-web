"use client";

import Link from "next/link";
import ProductImage from "../../components/ProductImage";
import TeamLogo from "../../components/TeamLogo";
import { Product } from "../../lib/types";
import type { LiveMatchData } from "../../hooks/useLiveMatches";
import { translateTeamNameToSpanish, translateTeamAbbr } from "@/lib/teamNames";
import { Flame } from "lucide-react";

interface ProductCardProps {
    item: Product;
    priority?: boolean;
    onPress?: (item: Product) => void;
    /** @deprecated Sin efecto: el glow de color fue retirado del sistema visual. */
    enableGlow?: boolean;
    topSeller?: boolean;
    liveMatch?: LiveMatchData | null;
}

export default function ProductCard({
    item,
    priority = false,
    onPress,
    topSeller = false,
    liveMatch = null,
}: ProductCardProps) {
    const {
        equipo,
        modelo,
        precio,
        imagen,
        logoEquipo,
        brand_name,
        brand_logo,
        trending_until,
        season,
        allows_customization,
        color_name,
        color_hex,
        sibling_colors,
    } = item;

    const displayName = equipo || brand_name || "";
    const displayLogo = logoEquipo || brand_logo || undefined;
    const isCustomizable = allows_customization !== false;
    const siblingList = sibling_colors && sibling_colors.length > 1 ? sibling_colors : null;

    // isLive: partido en curso via API, O activación manual admin
    const isLive = !!liveMatch || (trending_until ? new Date(trending_until) > new Date() : false);

    // Datos del marcador cuando viene de la API
    const rawOpponent = liveMatch ? (liveMatch.isHome ? liveMatch.awayTeam : liveMatch.homeTeam) : null;
    const opponent = rawOpponent ? translateTeamNameToSpanish(rawOpponent) : null;
    const rawOpponentAbbr = liveMatch
        ? (liveMatch.isHome ? liveMatch.awayAbbr : liveMatch.homeAbbr) ||
          (rawOpponent ? rawOpponent.slice(0, 3).toUpperCase() : null)
        : null;
    const opponentAbbr = rawOpponent ? translateTeamAbbr(rawOpponent, rawOpponentAbbr) : null;
    const ourScore = liveMatch ? (liveMatch.isHome ? liveMatch.homeScore : liveMatch.awayScore) : null;
    const theirScore = liveMatch ? (liveMatch.isHome ? liveMatch.awayScore : liveMatch.homeScore) : null;

    const productHref = `/producto/${item.slug || item.id}`;

    return (
        <Link
            href={productHref}
            onClick={onPress ? () => onPress(item) : undefined}
            aria-label={`Ver ${displayName} ${modelo}`}
            className="group relative bg-[#0b0c10] rounded-card md:rounded-[1.75rem] overflow-hidden border border-white/[0.08] before:absolute before:inset-x-0 before:top-0 before:h-px before:z-20 before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent
            hover:border-white/20 hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-300 ease-out cursor-pointer aspect-[4/5]
            shadow-card hover:shadow-raised
            w-full text-left block select-none"
        >
            {/* 🌟 Specular Highlight (Bisel de luz física en borde superior - §12 Apple Design) */}
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent z-20 pointer-events-none" />

            {/* 🖼️ Main Image */}
            <div className="absolute inset-0">
                <ProductImage
                    src={imagen}
                    alt={`${displayName} ${modelo}`}
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    priority={priority}
                />

                {/* Gradiente cinemático inferior — legibilidad del texto */}
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent opacity-95 group-hover:opacity-100 transition-opacity duration-300" />
                {/* Gradiente superior suave */}
                <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-transparent pointer-events-none" />
                {/* Vignette lateral sutil */}
                <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                        background:
                            "radial-gradient(ellipse at center, transparent 60%, rgba(0,0,0,0.45) 100%)",
                    }}
                />
                {/* Sutil tint primario en hover */}
                <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
            </div>

            {/* 🏷️ Escudo del Club o Logo de Marca — Flotante, limpio, con sombra física Apple (§12) */}
            {displayLogo && (
                <div className="absolute top-3.5 left-3.5 z-20 transition-transform duration-300 ease-out group-hover:scale-110 pointer-events-none">
                    <TeamLogo
                        src={displayLogo}
                        alt={displayName}
                        size={32}
                        className="w-7 h-7 sm:w-8 sm:h-8 object-contain filter drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]"
                    />
                </div>
            )}

            {/* 🔥 Badge de Partido o Top Seller */}
            {(isLive || topSeller) && (
                <div className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 z-20">
                    {isLive && liveMatch && (
                        <div
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-tag text-[10px] md:text-[11px] font-bold tracking-tight backdrop-blur-md shadow-md border ${
                                liveMatch.isFinished
                                    ? "bg-black/65 border-amber-500/30 text-amber-300"
                                    : liveMatch.isUpcoming
                                    ? "bg-black/65 border-blue-500/30 text-blue-200"
                                    : "bg-red-950/80 border-red-500/40 text-red-200"
                            }`}
                        >
                            <span
                                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                    liveMatch.isFinished
                                        ? "bg-amber-400"
                                        : liveMatch.isUpcoming
                                        ? "bg-blue-400"
                                        : "bg-red-400"
                                }`}
                            />
                            <span className="whitespace-nowrap">
                                {liveMatch.isUpcoming
                                    ? opponentAbbr
                                        ? `vs ${opponentAbbr}`
                                        : "PRÓXIMO"
                                    : liveMatch.isFinished
                                    ? opponentAbbr
                                        ? `vs ${opponentAbbr} · ${ourScore}-${theirScore}`
                                        : "FINAL"
                                    : opponentAbbr
                                    ? `vs ${opponentAbbr} · ${ourScore}-${theirScore}`
                                    : "EN VIVO"}
                            </span>
                        </div>
                    )}
                    {isLive && !liveMatch && (
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-tag text-[10px] md:text-[11px] font-bold bg-red-950/80 backdrop-blur-md text-red-200 border border-red-500/30 shadow-md">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                            <span>MATCHDAY</span>
                        </div>
                    )}
                    {!isLive && topSeller && (
                        <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-tag text-[10px] md:text-[11px] font-bold bg-black/60 backdrop-blur-md text-amber-300 border border-amber-400/30 shadow-md">
                            <Flame className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span>TOP</span>
                        </div>
                    )}
                </div>
            )}

            {/* 📝 Content Wrapper */}
            <div className="absolute inset-x-0 bottom-0 z-10 p-3 sm:p-4 pb-3 sm:pb-4 flex flex-col justify-end">
                {/* Encabezado de la tarjeta = equipo + modelo (evita decenas de H3 idénticos "Real Madrid") */}
                <h3 className="leading-tight tracking-tight">
                    <span className="block text-sm sm:text-base md:text-lg font-bold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] line-clamp-1">
                        {displayName}
                    </span>
                    {modelo && (
                        <>
                            <span className="sr-only"> · </span>
                            <span className="block text-white/80 text-[10px] sm:text-xs font-medium tracking-normal mt-0.5 line-clamp-1">
                                {modelo}
                            </span>
                        </>
                    )}
                </h3>

                {/* 🎨 Indicador de Colores Hermanos (Tenis) o Temporada dinámica (Camisetas) */}
                {siblingList ? (
                    <div className="flex items-center gap-1.5 mt-1">
                        <div className="flex items-center -space-x-1">
                            {siblingList.slice(0, 4).map((sib) => (
                                <span
                                    key={sib.id}
                                    className="w-2.5 h-2.5 rounded-full border border-white/45 shadow-sm shrink-0"
                                    style={{
                                        backgroundColor: sib.color_hex || "#e4e4e7",
                                    }}
                                />
                            ))}
                        </div>
                        <span className="text-white/80 text-[9px] sm:text-[10px] font-semibold tracking-tight">
                            {siblingList.length} colores
                        </span>
                    </div>
                ) : color_name ? (
                    <div className="flex items-center gap-1 mt-0.5">
                        {color_hex && (
                            <span
                                className="w-2 h-2 rounded-full border border-white/35 shrink-0"
                                style={{ backgroundColor: color_hex }}
                            />
                        )}
                        <span className="text-white/80 text-[9px] sm:text-[10px] font-medium truncate">
                            {color_name}
                        </span>
                    </div>
                ) : season ? (
                    <p className="text-white/75 text-[9px] sm:text-[10px] font-mono font-medium mt-0.5">
                        {season}
                    </p>
                ) : null}

                {/* Fila inferior: Precio en Cápsula y CTA Contextual */}
                <div className="mt-2.5 flex items-center justify-between gap-1.5 sm:gap-2 h-7 sm:h-8">
                    <div className="inline-flex items-center shrink-0 whitespace-nowrap px-2 sm:px-2.5 py-1 bg-white/[0.08] backdrop-blur-md border border-white/15 border-t-white/25 rounded-full">
                        <span className="text-white font-mono font-bold text-[10.5px] sm:text-xs md:text-sm tabular-nums tracking-tight whitespace-nowrap flex items-center gap-1">
                            <span>L</span>
                            <span>{precio.toLocaleString("es-HN")}</span>
                        </span>
                    </div>

                    <div
                        className="inline-flex items-center px-2.5 sm:px-3 py-1 rounded-full bg-primary border-t border-white/30 text-white text-[10.5px] sm:text-xs font-bold
                        opacity-90 max-sm:opacity-100 sm:opacity-0 sm:translate-y-1.5 sm:group-hover:opacity-100 sm:group-hover:translate-y-0
                        transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-95 cursor-pointer shrink-0"
                    >
                        <span className="tracking-tight">{isCustomizable ? "Personalizala" : "Elegir talla"}</span>
                    </div>
                </div>
            </div>
        </Link>
    );
}
