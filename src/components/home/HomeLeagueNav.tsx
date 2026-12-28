"use client";

import Image from "next/image";
import Link from "next/link";
import { Category, League } from "@/lib/types";
import { getLeagueLogoUrl } from "@/lib/leagueLogos";
import { leagueHref } from '@/lib/seo/catalogRoutes';

interface HomeLeagueNavProps {
    ligas?: League[];
    categorias?: Category[];
}

const PLACEHOLDER_LOGO = "/logos/ligas/placeholder.svg";

export default function HomeLeagueNav({ ligas = [], categorias = [] }: HomeLeagueNavProps) {
    // Ligas siempre desde la base de datos (sin listas escritas a mano)
    const displayLeagues = (ligas && ligas.length > 0)
        ? ligas
            .filter((l) => l.active !== false)
            .map((l) => ({
                id: l.id,
                name: l.nombre,
                slug: l.slug,
                href: leagueHref(l, categorias),
                logo: getLeagueLogoUrl(l.slug, l.nombre, l.imagen),
            }))
        : [];

    if (displayLeagues.length === 0) return null;

    return (
        <section aria-label="Explorar por ligas y competiciones" className="py-6 sm:py-8 border-b border-white/[0.06] bg-[#090a0e]/50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6">

                {/* Header de la sección */}
                <div className="flex items-center justify-between mb-4 sm:mb-5">
                    <h2 className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-white">
                        Explorá por Competición
                    </h2>

                    <Link
                        href="/catalogo"
                        className="text-xs font-bold text-white/80 hover:text-white transition-colors"
                    >
                        Todas las ligas →
                    </Link>
                </div>

                {/* Tira deslizante de ligas */}
                <div className="flex items-center gap-2.5 sm:gap-3.5 overflow-x-auto pb-2 scrollbar-none snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0">
                    {displayLeagues.map((league) => {
                        // Sin logo real: mostrar solo el nombre, nunca un placeholder genérico
                        const hasRealLogo = !!league.logo && league.logo !== PLACEHOLDER_LOGO;
                        return (
                            <Link
                                key={league.slug || league.name}
                                href={league.href}
                                className="group snap-start shrink-0 flex items-center gap-3 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-control bg-[#121319] hover:bg-white/[0.08] border border-white/[0.08] hover:border-white/20 transition-colors duration-200 active:scale-95"
                            >
                                {hasRealLogo && (
                                    <div className="relative w-7 h-7 sm:w-8 sm:h-8 shrink-0 flex items-center justify-center">
                                        <Image
                                            src={league.logo}
                                            alt=""
                                            width={32}
                                            height={32}
                                            className="object-contain w-full h-full"
                                        />
                                    </div>
                                )}
                                <span className="text-xs sm:text-sm font-bold text-white/90 group-hover:text-white whitespace-nowrap transition-colors">
                                    {league.name}
                                </span>
                            </Link>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
