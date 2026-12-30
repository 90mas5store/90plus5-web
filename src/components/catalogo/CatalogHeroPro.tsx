"use client";

import { useMemo } from "react";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import { getLeagueLogoUrl } from "@/lib/leagueLogos";
import { SEO } from "@/lib/config/site";
import { buttonClass } from "@/lib/ui/button";
import { useOrderPolicy } from '@/context/OrderPolicyContext';
import { buildValueProposition } from '@/lib/config/orderPolicy';

interface CatalogHeroProProps {
    /** Lo que el cliente escribió en el buscador */
    query?: string | null;
    categorySlug?: string | null;
    leagueSlug?: string | null;
    categoryName?: string;
    leagueName?: string;
    teamName?: string | null;
    /** El equipo de la ruta vende calzado, no camisas */
    isShoeTeam?: boolean;
    brandName?: string | null;
    leagueLogo?: string | null;
    onClearLeague?: () => void;
    onClearFilter?: () => void;
}

export default function CatalogHeroPro({
    query,
    categorySlug,
    leagueSlug,
    categoryName,
    leagueName,
    teamName,
    isShoeTeam = false,
    brandName,
    leagueLogo,
    onClearLeague,
    onClearFilter,
}: CatalogHeroProProps) {
    const valueProposition = buildValueProposition(useOrderPolicy());
    const isFiltered = Boolean(query || teamName || leagueName || brandName || categorySlug);
    const isShoeCategory = Boolean(
        isShoeTeam ||
            (categorySlug && /tenis|calzado|zapato|sneaker/i.test(categorySlug)) ||
            (categoryName && /tenis|calzado|zapato|sneaker/i.test(categoryName))
    );

    // Determinar título dinámico limpio
    const heroTitle = useMemo(() => {
        if (query) return `Resultados para “${query}”`;
        // Títulos con la consulta que la gente busca ("camisas de X"), salvo calzado
        if (teamName) return isShoeCategory ? teamName : `${SEO.jerseyPlural} de ${teamName}`;
        if (leagueName) return isShoeCategory ? leagueName : `${SEO.jerseyPlural} de ${leagueName}`;
        if (brandName) return `Colección ${brandName}`;
        if (categoryName) return categoryName;
        return "Catálogo";
    }, [query, teamName, leagueName, brandName, categoryName, isShoeCategory]);

    const activeLogo = useMemo(() => {
        if (!query && (leagueName || leagueSlug)) {
            return getLeagueLogoUrl(leagueSlug, leagueName, leagueLogo);
        }
        return null;
    }, [query, leagueName, leagueSlug, leagueLogo]);

    return (
        <header className="relative w-full overflow-hidden border-b border-white/[0.08] bg-[#07080a]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-6 relative z-10">
                {isFiltered ? (
                    /* VISTA CON FILTRO ACTIVO (Compacta, limpia, sin botones duplicados) */
                    <div className="flex items-center justify-between gap-4">
                        <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
                            {/* Logo del Equipo / Liga */}
                            {activeLogo && (
                                <div className="relative w-11 h-11 sm:w-13 sm:h-13 shrink-0 rounded-xl bg-white/[0.06] border border-white/10 p-2 flex items-center justify-center shadow-md backdrop-blur-md">
                                    <Image
                                        src={activeLogo}
                                        alt={heroTitle}
                                        width={36}
                                        height={36}
                                        className="object-contain w-full h-full filter drop-shadow-sm"
                                        priority
                                    />
                                </div>
                            )}

                            <div className="min-w-0">
                                <h1 className="break-words text-xl sm:text-2xl md:text-3xl font-black text-white tracking-tight">
                                    {heroTitle}
                                </h1>
                            </div>
                        </div>

                        {/* Enlace único contextual */}
                        {(onClearLeague || onClearFilter) && (
                            <button
                                onClick={!query && leagueName && onClearLeague ? onClearLeague : onClearFilter}
                                className={buttonClass('secondary', 'sm', 'shrink-0')}
                            >
                                <ArrowLeft className="w-3.5 h-3.5" />
                                Ver todo
                            </button>
                        )}
                    </div>
                ) : (
                    /* VISTA PRINCIPAL (Catálogo Completo) */
                    <div className="max-w-2xl">
                        <h1 className="text-xl sm:text-3xl md:text-4xl font-black text-white tracking-tight leading-tight">
                            {SEO.catalogH1}
                        </h1>

                        <p className="mt-1.5 text-xs sm:text-sm text-neutral-300 font-medium max-w-xl">
                            {valueProposition}
                        </p>
                    </div>
                )}
            </div>
        </header>
    );
}
