"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import Image from "next/image";
import dynamic from "next/dynamic";
import { Shield } from "lucide-react";
import { useLiveMatches, LiveMatchData } from "@/hooks/useLiveMatches";
import { Product } from "@/lib/types";
import { fetchProductsByTeamIds } from "@/lib/api";
import ProductCard from "@/components/ui/ProductCard";
import { translateTeamNameToSpanish, translateTeamShortName } from "@/lib/teamNames";
import { usePrefersReducedMotion } from "@/hooks/useOptimization";
import useToastMessage from "@/hooks/useToastMessage";
import { motion, AnimatePresence } from "@/lib/motion";
import { BUSINESS_LOGIC } from "@/lib/constants";
import { buttonClass } from "@/lib/ui/button";
import { useOrderPolicy } from '@/context/OrderPolicyContext';
import { isLiveMatch, sortMatches } from "@/lib/live-matches/matchQueue";
import { formatLeadTime } from '@/lib/config/orderPolicy';

const MatchCenterModal = dynamic(() => import("@/components/match/MatchCenterModal"), {
    ssr: false,
});

interface MatchdayLiveSectionProps {
    allProducts?: Product[];
}

export default function MatchdayLiveSection({ allProducts = [] }: MatchdayLiveSectionProps) {
    const policy = useOrderPolicy();
    const liveMatches = useLiveMatches();
    const [selectedMatch, setSelectedMatch] = useState<LiveMatchData | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [activeMatchIndex, setActiveMatchIndex] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [dynamicProducts, setDynamicProducts] = useState<Record<string, Product[]>>({});
    const prefersReducedMotion = usePrefersReducedMotion();
    const toast = useToastMessage();
    const tabsContainerRef = useRef<HTMLDivElement>(null);

    const activeEntries = useMemo(() => sortMatches(liveMatches), [liveMatches]);

    // Ajustar índice de forma segura si la cantidad de partidos cambia
    if (activeEntries.length > 0 && activeMatchIndex >= activeEntries.length) {
        setActiveMatchIndex(0);
    }

    // Rotación automática cada 7.5 segundos si hay más de 1 partido
    useEffect(() => {
        if (activeEntries.length <= 1 || isPaused || isModalOpen || prefersReducedMotion) return;

        const interval = setInterval(() => {
            setActiveMatchIndex((prev) => (prev + 1) % activeEntries.length);
        }, 7500);

        return () => clearInterval(interval);
    }, [activeEntries.length, isPaused, isModalOpen, prefersReducedMotion]);

    // Desplazar suavemente SOLO el contenedor horizontal sin mover la ventana del navegador
    useEffect(() => {
        const container = tabsContainerRef.current;
        if (!container) return;
        if (container.scrollWidth <= container.clientWidth) return;

        // Si es el primer elemento, siempre volver al inicio absoluto limpio (scrollLeft: 0)
        if (activeMatchIndex === 0) {
            container.scrollTo({
                left: 0,
                behavior: prefersReducedMotion ? "auto" : "smooth",
            });
            return;
        }

        // Si es el último elemento, llevar hasta el final del contenedor
        if (activeMatchIndex === activeEntries.length - 1) {
            container.scrollTo({
                left: container.scrollWidth,
                behavior: prefersReducedMotion ? "auto" : "smooth",
            });
            return;
        }

        const activeBtn = container.children[activeMatchIndex] as HTMLElement;
        if (activeBtn) {
            const containerRect = container.getBoundingClientRect();
            const btnRect = activeBtn.getBoundingClientRect();
            const offsetWithinContainer = (btnRect.left - containerRect.left) + container.scrollLeft;
            const targetLeft = offsetWithinContainer - (container.clientWidth / 2) + (btnRect.width / 2);
            container.scrollTo({
                left: Math.max(0, targetLeft),
                behavior: prefersReducedMotion ? "auto" : "smooth",
            });
        }
    }, [activeMatchIndex, activeEntries.length, prefersReducedMotion]);

    const currentMatchEntry = activeEntries[activeMatchIndex] || activeEntries[0];
    const currentMatch = currentMatchEntry ? currentMatchEntry[1] : null;

    const homeTeamName = currentMatch?.homeTeam || "";
    const awayTeamName = currentMatch?.awayTeam || "";
    const homeTeamId = currentMatch?.homeTeamId;
    const awayTeamId = currentMatch?.awayTeamId;

    // Cargar prendas de la base de datos específicamente para los clubes del partido activo
    useEffect(() => {
        if (!currentMatch) return;
        const matchKey = `${homeTeamName}_${awayTeamName}`;
        if (dynamicProducts[matchKey]) return;

        const teamIds: string[] = [];
        if (homeTeamId) teamIds.push(homeTeamId);
        if (awayTeamId) teamIds.push(awayTeamId);

        if (teamIds.length > 0) {
            fetchProductsByTeamIds(teamIds).then((prods) => {
                if (prods && prods.length > 0) {
                    setDynamicProducts((prev) => ({ ...prev, [matchKey]: prods }));
                }
            });
        }
    }, [currentMatch, homeTeamId, awayTeamId, homeTeamName, awayTeamName, dynamicProducts]);

    // Filtrar prendas exactas de los clubes del partido
    const matchProducts = useMemo(() => {
        if (!currentMatch) return [];
        const matchKey = `${homeTeamName}_${awayTeamName}`;
        const fromDynamic = dynamicProducts[matchKey] || [];

        const hName = translateTeamNameToSpanish(homeTeamName).toLowerCase();
        const aName = translateTeamNameToSpanish(awayTeamName).toLowerCase();
        const hRaw = homeTeamName.toLowerCase();
        const aRaw = awayTeamName.toLowerCase();

        // Buscar en el pool inicial por id o por nombre de club
        const fromPool = allProducts.filter((p) => {
            if (homeTeamId && p.team_id === homeTeamId) return true;
            if (awayTeamId && p.team_id === awayTeamId) return true;
            const eq = (p.equipo || "").toLowerCase();
            return (
                (hName && eq.includes(hName)) ||
                (aName && eq.includes(aName)) ||
                (hRaw && eq.includes(hRaw)) ||
                (aRaw && eq.includes(aRaw))
            );
        });

        const combinedMap = new Map<string, Product>();
        [...fromDynamic, ...fromPool].forEach((p) => combinedMap.set(p.id, p));
        return Array.from(combinedMap.values()).slice(0, 8);
    }, [allProducts, dynamicProducts, currentMatch, homeTeamName, awayTeamName, homeTeamId, awayTeamId]);

    // Formatear hora de inicio exacta para partidos próximos (debe ejecutarse antes de cualquier early return)
    const kickoffInfo = useMemo(() => {
        if (!currentMatch) return { day: "HOY", time: "Por comenzar" };

        if (currentMatch.startTime && currentMatch.startTime !== "vs") {
            const raw = currentMatch.startTime.trim();
            const parts = raw.split(/\s+/);
            if (parts.length >= 2 && /^(hoy|mañana|sáb|dom|lun|mar|mié|jue|sab|mie)/i.test(parts[0])) {
                return {
                    day: parts[0].toUpperCase(),
                    time: parts.slice(1).join(" "),
                };
            }
            if (/\d/.test(raw)) {
                return {
                    day: "HOY",
                    time: raw,
                };
            }
        }

        const dateSource = currentMatch.rawDate || (currentMatch.eventTimestamp ? new Date(currentMatch.eventTimestamp) : null);
        if (dateSource) {
            try {
                const d = new Date(dateSource);
                if (!isNaN(d.getTime())) {
                    const timeStr = d.toLocaleTimeString('en-US', {
                        hour: 'numeric',
                        minute: '2-digit',
                        hour12: true,
                        timeZone: 'America/Tegucigalpa',
                    });
                    return { day: "HOY", time: timeStr };
                }
            } catch {
                // fallback
            }
        }

        return { day: "HOY", time: "Por comenzar" };
    }, [currentMatch]);

    // Si no hay partidos hoy, ocultar completamente la sección para no dejar huecos
    if (!currentMatch || activeEntries.length === 0) {
        return null;
    }

    const isLive = isLiveMatch(currentMatch);
    const homeName = translateTeamNameToSpanish(currentMatch.homeTeam);
    const awayName = translateTeamNameToSpanish(currentMatch.awayTeam);
    const homeShort = translateTeamShortName(homeName, currentMatch.homeShortTeam);
    const awayShort = translateTeamShortName(awayName, currentMatch.awayShortTeam);
    const competitionName = currentMatch.leagueName;

    return (
        <section
            aria-label="Partidos de hoy"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onTouchStart={() => setIsPaused(true)}
            onTouchEnd={() => {
                setTimeout(() => setIsPaused(false), 6000);
            }}
            className="py-8 sm:py-14 my-6 sm:my-8 border-y border-white/[0.08] bg-[#0b0c11] relative overflow-hidden"
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
                {/* Header de la sección */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-5 sm:mb-7">
                    <div>
                        <h2 className="text-xl sm:text-3xl font-black text-white tracking-tight">
                            {isLive ? "Partidos en juego ahora" : currentMatch.isFinished ? "Resultados de hoy" : "Partidos de hoy"}
                        </h2>
                        <p className="text-white/75 text-xs sm:text-sm font-medium mt-0.5">
                            Marcador del partido y las camisetas de los dos equipos.
                        </p>
                    </div>

                    {/* Selector de partidos si hay más de 1 */}
                    {activeEntries.length > 1 && (
                        <div
                            ref={tabsContainerRef}
                            className="relative flex items-center gap-1.5 p-1 rounded-control bg-white/[0.04] border border-white/5 overflow-x-auto pb-1 scrollbar-none w-full sm:w-auto"
                        >
                            {activeEntries.map(([id, m], idx) => {
                                const hFull = translateTeamNameToSpanish(m.homeTeam);
                                const aFull = translateTeamNameToSpanish(m.awayTeam);
                                const hShort = translateTeamShortName(hFull, m.homeShortTeam);
                                const aShort = translateTeamShortName(aFull, m.awayShortTeam);
                                const active = idx === activeMatchIndex;
                                return (
                                    <button
                                        key={id}
                                        type="button"
                                        onClick={() => {
                                            setActiveMatchIndex(idx);
                                            setIsPaused(true);
                                            setTimeout(() => setIsPaused(false), 8000);
                                        }}
                                        className="relative min-h-9 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors select-none"
                                    >
                                        {active && (
                                            <motion.div
                                                layoutId="matchdayActiveTabPill"
                                                className="absolute inset-0 rounded-xl bg-white shadow-md z-0"
                                                transition={{ type: "spring", damping: 28, stiffness: 380 }}
                                            />
                                        )}
                                        <span className={`relative z-10 transition-colors duration-200 ${
                                            active ? "text-black font-bold" : "text-white/80 hover:text-white"
                                        }`}>
                                            <span className="sm:hidden">{hShort} vs {aShort}</span>
                                            <span className="hidden sm:inline">{hFull} vs {aFull}</span>
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Marcador del Partido Seleccionado */}
                <div className="rounded-card border border-white/10 border-t-white/20 bg-white/[0.03] backdrop-blur-xl p-4 sm:p-6 mb-6 sm:mb-8 overflow-hidden min-h-[175px] sm:min-h-[195px] flex flex-col justify-between">
                    <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                            key={currentMatchEntry ? currentMatchEntry[0] : activeMatchIndex}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                            className="w-full"
                        >
                            {competitionName && (
                                <p className="mb-3 sm:mb-4 text-center text-xs font-semibold text-neutral-300">{competitionName}</p>
                            )}

                            <div className="flex items-center justify-between gap-2 sm:gap-6">
                                {/* EQUIPO LOCAL */}
                                <div className="flex flex-col sm:flex-row items-center gap-1.5 sm:gap-4 flex-1 sm:justify-start text-center sm:text-left min-w-0">
                                    <div className="w-10 h-10 sm:w-16 sm:h-16 flex items-center justify-center shrink-0">
                                        {currentMatch.homeLogo ? (
                                            <Image
                                                src={currentMatch.homeLogo}
                                                alt={homeName}
                                                width={48}
                                                height={48}
                                                className="object-contain max-h-8 max-w-8 sm:max-h-12 sm:max-w-12"
                                            />
                                        ) : (
                                            <Shield className="w-5 h-5 sm:w-7 sm:h-7 text-gray-400" />
                                        )}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-sm sm:text-lg font-black leading-tight text-white">
                                            <span className="sm:hidden">{homeShort}</span>
                                            <span className="hidden sm:inline">{homeName}</span>
                                        </p>
                                    </div>
                                </div>

                                {/* MARCADOR / HORA DE INICIO - Tipografía clara, sin 0' ni píldoras */}
                                <div className="flex flex-col items-center justify-center px-2 sm:px-6 shrink-0">
                                    {currentMatch.isUpcoming ? (
                                        <div className="flex flex-col items-center justify-center text-center">
                                            <span className="text-xs font-bold text-amber-400 uppercase tracking-widest">
                                                {kickoffInfo.day}
                                            </span>
                                            <div className="text-xl sm:text-3xl font-black text-white tracking-tight tabular-nums mt-0.5">
                                                {kickoffInfo.time}
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-2 sm:gap-4">
                                            <span className="text-2xl sm:text-5xl font-black text-white tabular-nums">
                                                {currentMatch.homeScore ?? 0}
                                            </span>
                                            <span className="text-base sm:text-2xl font-black text-white/70">-</span>
                                            <span className="text-2xl sm:text-5xl font-black text-white tabular-nums">
                                                {currentMatch.awayScore ?? 0}
                                            </span>
                                        </div>
                                    )}

                                    {isLive && (
                                        <div className="flex items-center gap-1.5 text-xs font-bold text-red-400 mt-1 sm:mt-1.5">
                                            <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                                            <span>{currentMatch.displayClock || "En vivo"}</span>
                                        </div>
                                    )}
                                    {currentMatch.isFinished && (
                                        <span className="text-xs font-semibold text-white/80 mt-1 uppercase tracking-wider">
                                            Finalizado
                                        </span>
                                    )}
                                </div>

                                {/* EQUIPO VISITANTE */}
                                <div className="flex flex-col-reverse sm:flex-row items-center gap-1.5 sm:gap-4 flex-1 justify-end text-center sm:text-right min-w-0">
                                    <div className="min-w-0">
                                        <p className="text-sm sm:text-lg font-black leading-tight text-white">
                                            <span className="sm:hidden">{awayShort}</span>
                                            <span className="hidden sm:inline">{awayName}</span>
                                        </p>
                                    </div>
                                    <div className="w-10 h-10 sm:w-16 sm:h-16 flex items-center justify-center shrink-0">
                                        {currentMatch.awayLogo ? (
                                            <Image
                                                src={currentMatch.awayLogo}
                                                alt={awayName}
                                                width={48}
                                                height={48}
                                                className="object-contain max-h-8 max-w-8 sm:max-h-12 sm:max-w-12"
                                            />
                                        ) : (
                                            <Shield className="w-5 h-5 sm:w-7 sm:h-7 text-gray-400" />
                                        )}
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </AnimatePresence>

                    {/* Botón para abrir el Match Center con estadísticas */}
                    <div className="mt-4 pt-3 border-t border-white/10 flex justify-center">
                        <button
                            onClick={() => {
                                if (typeof window !== "undefined" && window.trackEvent) {
                                    window.trackEvent("matchday_click", {
                                        section: "live_section",
                                        action: "open_match_center",
                                        matchId: currentMatchEntry?.[0],
                                        homeTeam: homeName,
                                        awayTeam: awayName,
                                    });
                                }
                                setSelectedMatch(currentMatch);
                                setIsModalOpen(true);
                            }}
                            className={buttonClass('secondary')}
                        >
                            <span>Ver el partido</span>
                        </button>
                    </div>
                </div>

                {/* Camisetas de Fútbol de los Equipos en Cancha */}
                {matchProducts.length > 0 ? (
                    <div>
                        <div className="flex items-center justify-between mb-3 sm:mb-4">
                            <h3 className="text-xs sm:text-base font-bold text-white">
                                Camisetas de este partido
                            </h3>
                        </div>

                        <AnimatePresence mode="wait" initial={false}>
                            <motion.div
                                key={`prods-${currentMatchEntry ? currentMatchEntry[0] : activeMatchIndex}`}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -8 }}
                                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                                className="flex gap-3 sm:gap-4 overflow-x-auto pb-2 scrollbar-none snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0"
                            >
                                {matchProducts.map((prod) => (
                                    <div key={prod.id} className="snap-start shrink-0 w-[160px] sm:w-[220px]">
                                        <ProductCard
                                            item={prod}
                                            liveMatch={currentMatch}
                                            onPress={() => toast.loading("Cargando personalización...")}
                                        />
                                    </div>
                                ))}
                            </motion.div>
                        </AnimatePresence>
                    </div>
                ) : (
                    /* Si ninguno de los dos clubes tiene prendas en stock inmediato, ofrecer pedido especial sin confundir con otros equipos */
                    <div className="border-t border-white/10 pt-5 sm:pt-7 text-center max-w-lg mx-auto space-y-3">
                        <div className="space-y-1">
                            <h4 className="text-xs sm:text-sm font-bold text-white">
                                ¿Buscás la camiseta de {homeName} o {awayName}?
                            </h4>
                            <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                                Te traemos la actual o una de otra temporada, por encargo, en {formatLeadTime(policy)}.
                            </p>
                        </div>
                        <a
                            href={`https://wa.me/${BUSINESS_LOGIC.CONTACT.WHATSAPP_NUMBER}?text=${encodeURIComponent(`Hola 90+5 Store, quisiera cotizar la camiseta de ${homeName} / ${awayName}`)}`}
                            onClick={() => {
                                if (typeof window !== "undefined" && window.trackEvent) {
                                    window.trackEvent("whatsapp_click", {
                                        slug: "cotizar-matchday",
                                        productName: `Cotización Matchday (${homeName} vs ${awayName})`,
                                        teamName: `${homeName} / ${awayName}`,
                                    });
                                }
                            }}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={buttonClass('primary')}
                        >
                            <span>Cotizar por WhatsApp</span>
                        </a>
                    </div>
                )}
            </div>

            {/* Modal de Centro de Partido */}
            {isModalOpen && selectedMatch && (
                <MatchCenterModal
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    match={selectedMatch}
                />
            )}
        </section>
    );
}
