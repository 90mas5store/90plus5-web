"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import ProductCard from "@/components/ui/ProductCard";
import { useLiveMatches } from "@/hooks/useLiveMatches";
import { trackMatchday } from "@/lib/analytics/matchday";
import { fetchProductsByTeamIds } from "@/lib/api";
import { isLiveMatch, sortMatches } from "@/lib/live-matches/matchQueue";
import { matchStatusText, matchTeams } from "@/lib/live-matches/matchText";
import { buildCatalogHref } from "@/lib/seo/catalogRoutes";
import type { Product } from "@/lib/types";

const MAX_MATCHES = 3;
const MAX_PRODUCTS = 8;

/** Reparte los lugares entre los equipos, para que uno solo no llene la fila. */
function pickByTurns(products: Product[], teamIds: string[]): Product[] {
    const byTeam = teamIds.map((id) => products.filter((product) => product.team_id === id));
    const longest = Math.max(0, ...byTeam.map((list) => list.length));
    return Array.from({ length: longest }, (_, turn) => byTeam.flatMap((list) => list[turn] ?? [])).flat().slice(0, MAX_PRODUCTS);
}

function TeamName({ team }: { team: { id: string | null; name: string } }) {
    if (!team.id) return <span>{team.name}</span>;
    return (
        <Link
            href={buildCatalogHref({ equipo: team.id })}
            onClick={() => trackMatchday("click", "portada", { teamId: team.id, action: "equipo" })}
            className="inline-flex min-h-11 items-center underline decoration-white/40 underline-offset-4 hover:decoration-white"
        >
            {team.name}
        </Link>
    );
}

/** Los equipos que juegan hoy y sus camisas. Sin partidos por jugar, la sección no aparece. */
export default function MatchdayLiveSection() {
    const liveMatches = useLiveMatches();
    const [products, setProducts] = useState<Product[]>([]);
    const sectionRef = useRef<HTMLElement>(null);

    const matches = useMemo(() => sortMatches(liveMatches).slice(0, MAX_MATCHES), [liveMatches]);
    // Como texto: el marcador cambia cada 30 s, pero los equipos no
    const teamKey = matches.flatMap(([, { homeTeamId, awayTeamId }]) => [homeTeamId, awayTeamId]).filter(Boolean).join(",");

    useEffect(() => {
        if (!teamKey) return;
        let isCurrent = true;
        const teamIds = teamKey.split(",");
        fetchProductsByTeamIds(teamIds).then((found) => {
            if (isCurrent) setProducts(pickByTurns(found, teamIds));
        });
        return () => {
            isCurrent = false;
        };
    }, [teamKey]);

    const isVisible = matches.length > 0 && products.length > 0;
    const promo = matches.find(([, match]) => match.promo)?.[1].promo;

    // Cuenta la vista solo cuando el cliente llega hasta aquí, no al cargar la portada
    useEffect(() => {
        const section = sectionRef.current;
        if (!isVisible || !section) return;
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            trackMatchday("view", "portada");
            observer.disconnect();
        }, { rootMargin: "0px 0px -120px 0px" });
        observer.observe(section);
        return () => observer.disconnect();
    }, [isVisible]);

    if (!isVisible) return null;

    return (
        <section ref={sectionRef} aria-labelledby="matchday-title" className="border-y border-white/[0.08] py-8 sm:py-12">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
                <h2 id="matchday-title" className="text-xl sm:text-3xl font-black tracking-tight text-white">Juegan hoy</h2>
                {promo && (
                    <p className="mt-1 text-sm text-neutral-300">
                        {promo.discountPct}% de descuento en las camisas del equipo que está en la cancha, con el código {promo.code}.
                    </p>
                )}
                <ul className="mt-3 divide-y divide-white/[0.08]">
                    {matches.map(([id, match]) => {
                        const { home, away } = matchTeams(match);
                        const isLive = isLiveMatch(match);
                        return (
                            <li key={id} className="flex flex-wrap items-center justify-between gap-x-4 text-sm sm:text-base">
                                <p className="flex min-h-11 flex-wrap items-center gap-x-2 font-bold text-white">
                                    <TeamName team={home} />
                                    <span className="tabular-nums text-neutral-300">{isLive ? `${match.homeScore}-${match.awayScore}` : "vs"}</span>
                                    <TeamName team={away} />
                                </p>
                                <p className={`pb-2 sm:pb-0 text-sm font-semibold ${isLive ? "text-red-400" : "text-neutral-400"}`}>{matchStatusText(match)}</p>
                            </li>
                        );
                    })}
                </ul>
                <div className="-mx-4 mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-2 scrollbar-none sm:mx-0 sm:scroll-px-0 sm:gap-4 sm:px-0">
                    {products.map((product) => (
                        <div key={product.id} className="w-[160px] shrink-0 snap-start sm:w-[220px]">
                            <ProductCard
                                item={product}
                                onPress={() => trackMatchday("click", "portada", { teamId: product.team_id, action: "camisa" })}
                            />
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
