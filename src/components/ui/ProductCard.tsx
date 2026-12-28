"use client";

import Link from "next/link";
import ProductImage from "../../components/ProductImage";
import TeamLogo from "../../components/TeamLogo";
import { Product } from "../../lib/types";
import type { LiveMatchData } from "../../hooks/useLiveMatches";
import { translateTeamNameToSpanish, translateTeamAbbr } from "@/lib/teamNames";
import { formatPrice, hasPriceRange } from '@/lib/products/price';

interface ProductCardProps {
    item: Product;
    priority?: boolean;
    onPress?: (item: Product) => void;
    /** @deprecated Sin efecto: el glow de color fue retirado del sistema visual. */
    enableGlow?: boolean;
    topSeller?: boolean;
    liveMatch?: LiveMatchData | null;
    /** Ancho de la foto para el navegador, si la tarjeta no va en la grilla del catálogo. */
    sizes?: string;
}

export default function ProductCard({
    item,
    priority = false,
    onPress,
    topSeller = false,
    liveMatch: teamMatch = null,
    sizes = "(max-width: 1024px) 50vw, 25vw",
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
        color_name,
        color_hex,
        sibling_colors,
    } = item;

    // Un partido terminado ya no es noticia
    const liveMatch = teamMatch?.isFinished ? null : teamMatch;

    const displayName = equipo || brand_name || "";
    const displayLogo = logoEquipo || brand_logo || undefined;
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

    const matchText = liveMatch
        ? [opponentAbbr ? `vs ${opponentAbbr}` : liveMatch.isUpcoming ? "Juega hoy" : "En vivo", !liveMatch.isUpcoming && opponentAbbr ? `${ourScore}-${theirScore}` : null].filter(Boolean).join(" · ")
        : isLive ? "Juega hoy" : topSeller ? "De las más pedidas" : null;

    return (
        <Link
            href={productHref}
            onClick={onPress ? () => onPress(item) : undefined}
            aria-label={`Ver ${displayName} ${modelo}`}
            className="group block w-full select-none rounded-2xl text-left transition-transform duration-200 active:scale-[0.98]"
        >
            {/* La foto va limpia: ningún texto encima de la camisa */}
            <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-[#14161b]">
                <ProductImage
                    src={imagen}
                    alt={`${displayName} ${modelo}`}
                    sizes={sizes}
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
                    priority={priority}
                />
            </div>

            <div className="flex items-start gap-2 px-0.5 pt-2.5">
                {displayLogo && <TeamLogo src={displayLogo} alt="" size={24} className="mt-0.5 h-5 w-5 shrink-0 object-contain sm:h-6 sm:w-6" />}
                <div className="min-w-0 flex-1">
                    {/* Equipo + modelo: evita decenas de encabezados iguales */}
                    <h3 className="leading-tight">
                        <span className="block truncate text-sm font-bold text-white sm:text-base">{displayName}</span>
                        {modelo && (
                            <>
                                <span className="sr-only"> · </span>
                                <span className="mt-0.5 block truncate text-xs text-neutral-300 sm:text-sm">{modelo}</span>
                            </>
                        )}
                    </h3>
                    {siblingList ? (
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-neutral-400">
                            <span className="flex -space-x-1" aria-hidden="true">
                                {siblingList.slice(0, 4).map((sibling) => (
                                    <span key={sibling.id} className="h-2.5 w-2.5 rounded-full border border-white/45" style={{ backgroundColor: sibling.color_hex || "#e4e4e7" }} />
                                ))}
                            </span>
                            {siblingList.length} colores
                        </p>
                    ) : (color_name || season) && (
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-neutral-400">
                            {color_name && color_hex && <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full border border-white/35" style={{ backgroundColor: color_hex }} />}
                            <span className="truncate">{color_name || season}</span>
                        </p>
                    )}
                    <p className="mt-1 text-sm font-black tabular-nums text-white sm:text-base">
                        {hasPriceRange(item) && <span className="text-xs font-medium text-neutral-400">Desde </span>}
                        <span>L {formatPrice(precio)}</span>
                    </p>
                    {matchText && (
                        <p className={`mt-0.5 truncate text-xs font-semibold ${isLive ? "text-red-400" : "text-neutral-400"}`}>{matchText}</p>
                    )}
                </div>
            </div>
        </Link>
    );
}
