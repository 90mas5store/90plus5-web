"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useClientValue } from "@/hooks/useClientValue";
import { useFirstInteraction } from "@/hooks/useFirstInteraction";
import { useLiveMatches, LiveMatchData, LiveGoalAlert } from "@/hooks/useLiveMatches";
import { usePrefersReducedMotion } from "@/hooks/useOptimization";
import { formatDiscountLabel } from "@/lib/config/share";
import { isLiveMatch, sortMatches } from "@/lib/live-matches/matchQueue";
import { buildCatalogHref } from "@/lib/seo/catalogRoutes";
import { translateTeamNameToSpanish, translateTeamShortName } from "@/lib/teamNames";
import { buttonClass } from "@/lib/ui/button";

const ROTATION_MS = 7500;

/** La promo solo se anuncia si aplica a las camisetas de ese equipo. */
function promoFor(match?: LiveMatchData, teamId?: string | null) {
  return match?.promo && teamId && match.promo.teamIds.includes(teamId) ? match.promo : null;
}

/** "34'", "Medio tiempo", "Hoy, 7:00 PM" */
function statusText(match: LiveMatchData): string {
  if (match.isUpcoming) {
    const time = match.startTime?.trim();
    if (!time || time === "vs") return "Hoy";
    return /^\d/.test(time) ? `Hoy, ${time}` : time;
  }
  if (match.isHalftime) return "Medio tiempo";
  return match.displayClock || (match.minute ? `${match.minute}'` : "En vivo");
}

function teamsOf(match: LiveMatchData) {
  const side = (name: string, dbName?: string | null, short?: string, logo?: string | null) => {
    const fullName = dbName || translateTeamNameToSpanish(name);
    return { fullName, shortName: translateTeamShortName(fullName, short), logo };
  };
  return {
    home: side(match.homeTeam, match.homeTeamDbName, match.homeShortTeam, match.homeLogo),
    away: side(match.awayTeam, match.awayTeamDbName, match.awayShortTeam, match.awayLogo),
  };
}

const shortName = (name: string) => translateTeamShortName(translateTeamNameToSpanish(name));

function TeamLogo({ src }: { src?: string | null }) {
  if (!src) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className="h-5 w-5 shrink-0 object-contain" onError={(e) => { e.currentTarget.style.display = "none"; }} />
  );
}

const MatchCenterModal = dynamic(() => import("@/components/match/MatchCenterModal"), { ssr: false });

export default function MatchdayHeaderBanner() {
  const pathname = usePathname();
  const liveMatches = useLiveMatches();
  const [selectedMatch, setSelectedMatch] = useState<LiveMatchData | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [goalQueue, setGoalQueue] = useState<LiveGoalAlert[]>([]);
  const [currentMatchIndex, setCurrentMatchIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const prefersReducedMotion = usePrefersReducedMotion();
  const canPushContent = useFirstInteraction();

  // Escuchar eventos globales de gol para activar el Ticker Takeover
  useEffect(() => {
    const handleGoal = (e: Event) => {
      const customEvt = e as CustomEvent<LiveGoalAlert>;
      if (customEvt.detail) {
        // Feedback háptico en dispositivos móviles al anotar un gol
        if (typeof window !== 'undefined' && 'vibrate' in navigator) {
          try {
            navigator.vibrate([150, 80, 150]);
          } catch {}
        }

        setGoalQueue(prev => {
          const isDuplicate = prev.some(
            g => g.id === customEvt.detail.id ||
                 (g.homeTeam.toLowerCase() === customEvt.detail.homeTeam.toLowerCase() &&
                  g.awayTeam.toLowerCase() === customEvt.detail.awayTeam.toLowerCase() &&
                  g.homeScore === customEvt.detail.homeScore &&
                  g.awayScore === customEvt.detail.awayScore)
          );
          if (isDuplicate) return prev;
          return [...prev, customEvt.detail];
        });
      }
    };
    window.addEventListener('matchday:goal', handleGoal);
    return () => window.removeEventListener('matchday:goal', handleGoal);
  }, []);

  // Avanzar la cola de goles secuencialmente cada 7 segundos
  useEffect(() => {
    if (goalQueue.length === 0) return;
    const timer = setTimeout(() => {
      setGoalQueue(prev => prev.slice(1));
    }, 7000);
    return () => clearTimeout(timer);
  }, [goalQueue]);

  // Soporte de apertura directa de Match Center vía URL (?match=equipo).
  // Se resuelve una sola vez, cuando ya hay partidos cargados (ajuste durante el render).
  const urlSearch = useClientValue(() => window.location.search, '');
  const [deepLinkHandled, setDeepLinkHandled] = useState(false);
  if (!deepLinkHandled && urlSearch && Object.keys(liveMatches).length > 0) {
    setDeepLinkHandled(true);
    const params = new URLSearchParams(urlSearch);
    const matchQuery = params.get('match') || params.get('partido');
    if (matchQuery) {
      const q = matchQuery.toLowerCase().trim();
      const found = Object.values(liveMatches).find(
        m => m.homeTeam.toLowerCase().includes(q) || m.awayTeam.toLowerCase().includes(q)
      );
      if (found) {
        setSelectedMatch(found);
        setIsModalOpen(true);
      }
    }
  }

  // Un partido terminado ya no es noticia: la barra solo muestra lo que se juega o falta por jugar hoy
  const matches = sortMatches(liveMatches).filter(([, match]) => !match.isFinished);
  const count = matches.length;
  const isMultiple = count > 1;

  useEffect(() => {
    if (!isMultiple || isPaused || prefersReducedMotion) return;
    const interval = setInterval(() => setCurrentMatchIndex((prev) => (prev + 1) % count), ROTATION_MS);
    return () => clearInterval(interval);
  }, [count, isMultiple, isPaused, prefersReducedMotion]);

  // Protección de índice si cambia el número de partidos (ajuste durante el render)
  if (currentMatchIndex >= count && count > 0) setCurrentMatchIndex(0);

  const modal = <MatchCenterModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} match={selectedMatch} />;
  const currentGoal = goalQueue[0] || null;

  // Los partidos llegan después de pintar la página: la barra espera al primer toque para no
  // empujar lo que el cliente está leyendo. Sin barra se conserva el modal, por si llegó con ?match=
  if (!currentGoal && (pathname === "/" || count === 0 || !canPushContent)) return modal;

  const openMatch = (match: LiveMatchData) => {
    setSelectedMatch(match);
    setIsModalOpen(true);
  };

  const step = (offset: number) => {
    setIsPaused(true);
    setCurrentMatchIndex((prev) => (prev + offset + count) % count);
  };

  if (currentGoal) {
    const { matchData, scoringTeam, homeTeam, awayTeam, homeScore, awayScore, scoringPlayer, minute } = currentGoal;
    const teamName = translateTeamNameToSpanish(scoringTeam);
    const promo = promoFor(matchData, scoringTeam === homeTeam ? matchData.homeTeamId : matchData.awayTeamId);
    return (
      <>
        <div role="status" className="relative z-30 w-full border-b border-white/[0.08] bg-[#0c0d12]">
          <div className="mx-auto flex max-w-7xl items-center gap-x-2 sm:gap-x-4 px-4 py-2 sm:px-6">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-extrabold text-white">¡Gol de {translateTeamShortName(teamName)}!</p>
              <p className="truncate text-xs text-neutral-300">
                {shortName(homeTeam)} <span className="font-bold tabular-nums text-white">{homeScore}-{awayScore}</span>{" "}
                {shortName(awayTeam)}
                {scoringPlayer ? ` · ${scoringPlayer}` : ""}
                {scoringPlayer && minute ? ` ${minute}` : ""}
              </p>
            </div>
            <Link href={`/catalogo?query=${encodeURIComponent(teamName)}`} aria-label={`Ver camisetas de ${teamName}${promo ? `, ${formatDiscountLabel(promo.discountPct)}` : ""}`} className={buttonClass("primary", "sm", "min-h-11 shrink-0")}>
              {promo ? formatDiscountLabel(promo.discountPct) : "Camisetas"}
            </Link>
            <button
              type="button"
              onClick={() => setGoalQueue((prev) => prev.slice(1))}
              aria-label="Cerrar aviso de gol"
              className="-mr-2 flex h-11 w-9 shrink-0 items-center justify-center text-neutral-400 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
        {modal}
      </>
    );
  }

  const [entryId, match] = matches[currentMatchIndex] ?? matches[0];
  const { home, away } = teamsOf(match);
  const isLive = isLiveMatch(match);
  // Los partidos se buscan por equipos de la tienda: si el local no lo es, lo es el visitante
  const storeTeam = match.hasHomeTeamInDb || match.homeTeamId
    ? { id: match.homeTeamId || entryId, name: home.fullName }
    : match.hasAwayTeamInDb || match.awayTeamId
      ? { id: match.awayTeamId, name: away.fullName }
      : null;
  const promo = promoFor(match, storeTeam?.id);
  const arrowClass = "flex h-11 w-9 shrink-0 items-center justify-center text-neutral-400 hover:text-white transition-colors";

  return (
    <>
      <section
        aria-label="Partidos de hoy"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocus={() => setIsPaused(true)}
        className="relative z-30 w-full border-b border-white/[0.08] bg-[#0a0c10]"
      >
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-1 px-2 sm:gap-3 sm:px-6">
          {isMultiple && (
            <button type="button" onClick={() => step(-1)} aria-label="Partido anterior" className={arrowClass}>
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={() => openMatch(match)}
            aria-label={`${home.fullName} contra ${away.fullName}, ${statusText(match)}. Ver el partido`}
            className="flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-0.5"
          >
            <span className={`flex items-center gap-1.5 text-xs font-bold ${isLive ? "text-red-400" : "text-neutral-400"}`}>
              {isLive && <span className="h-1.5 w-1.5 rounded-full bg-red-500" />}
              {statusText(match)}
            </span>
            <span className="flex max-w-full items-center justify-center gap-1.5 text-xs font-bold text-white sm:gap-2 sm:text-sm">
              <TeamLogo src={home.logo} />
              <span className="truncate">{home.shortName}</span>
              <span className="shrink-0 tabular-nums text-neutral-300">{isLive ? `${match.homeScore}-${match.awayScore}` : "vs"}</span>
              <span className="truncate">{away.shortName}</span>
              <TeamLogo src={away.logo} />
            </span>
          </button>
          {isMultiple && (
            <button type="button" onClick={() => step(1)} aria-label="Siguiente partido" className={arrowClass}>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          {storeTeam && (
            <Link
              href={storeTeam.id ? buildCatalogHref({ equipo: storeTeam.id }) : `/catalogo?query=${encodeURIComponent(storeTeam.name)}`}
              aria-label={`Ver camisetas de ${storeTeam.name}${promo ? `, ${formatDiscountLabel(promo.discountPct)}` : ""}`}
              className={buttonClass("secondary", "sm", "min-h-11 shrink-0")}
            >
              {promo ? formatDiscountLabel(promo.discountPct) : "Camisetas"}
            </Link>
          )}
        </div>
      </section>
      {modal}
    </>
  );
}
