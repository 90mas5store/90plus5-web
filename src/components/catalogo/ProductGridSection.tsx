"use client";

import React from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowRight, Info, MessageCircle, Sparkles } from "lucide-react";
import ProductCard from "@/components/ui/ProductCard";
import { Product } from "@/lib/types";
import type { LiveMatchData } from "@/hooks/useLiveMatches";
import type { SearchExecutionMeta } from "@/lib/search/searchEngine";
import { BUSINESS_LOGIC } from "@/lib/constants";
import CatalogEmptyState from "./CatalogEmptyState";
import { AskForModelNote, VersionsNote } from "./CatalogInFeedNote";
import type { ProductDetailsSettings } from "@/lib/config/productDetails";
import { partialMatchMessage } from "@/lib/search/partialMatch";
import { buttonClass } from "@/lib/ui/button";

/** Lugar de cada franja: tras 8 modelos (filas completas) y tras 16, o al final si hay menos. */
const VERSIONS_NOTE_AFTER = 8;
const ASK_NOTE_AFTER = 16;

interface ProductGridSectionProps {
    loading: boolean;
    loadingMore: boolean;
    productos: Product[];
    totalProducts: number;
    topSellerIds: string[];
    liveMatches: Record<string, LiveMatchData | null>;
    queryParam?: string | null;
    searchMeta?: SearchExecutionMeta;
    isShoeCategory?: boolean;
    productDetails: ProductDetailsSettings;
    /** Quita los filtros, o abre el catálogo completo si no hay ninguno */
    hasFilters: boolean;
    onClearFilters: () => void;
    onLoadMore: () => void;
    /** Lugar del primer producto mostrado dentro del listado completo */
    firstPosition: number;
    previousHref: string | null;
    nextHref: string;
}

export default function ProductGridSection({
    loading,
    loadingMore,
    productos,
    totalProducts,
    topSellerIds,
    liveMatches,
    queryParam,
    searchMeta,
    isShoeCategory = false,
    productDetails,
    hasFilters,
    onClearFilters,
    onLoadMore,
    firstPosition,
    previousHref,
    nextHref,
}: ProductGridSectionProps) {
    const cleanQuery = queryParam?.trim() || "";
    const isPartialMatch = Boolean(cleanQuery && productos.length > 0 && searchMeta?.matchQuality === "partial");
    const hasCorrections = Boolean(
        cleanQuery && productos.length > 0 && !isPartialMatch && (searchMeta?.correctedTerms?.length ?? 0) > 0
    );

    const whatsappUrl = `https://wa.me/${BUSINESS_LOGIC.CONTACT.WHATSAPP_NUMBER}?text=${encodeURIComponent(
        `¡Hola 90+5 Store! Busqué "${cleanQuery}" en el catálogo online y no vi esa variante exacta. ¿Me confirman si la pueden traer bajo pedido?`
    )}`;

    const lastPosition = firstPosition + productos.length - 1;

    return (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-4 sm:mt-8 mb-10">
            {/* Banner contextual de coincidencia parcial o corrección ortográfica */}
            {!loading && isPartialMatch && (
                <div className="mb-6 p-4 rounded-2xl bg-amber-500/[0.06] border border-amber-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 text-xs sm:text-sm text-amber-100/90">
                        <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <span>{partialMatchMessage(searchMeta, cleanQuery)}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {searchMeta?.suggestedAlternative && (
                            <Link
                                href={searchMeta.suggestedAlternative.href}
                                className={buttonClass('secondary', 'sm')}
                            >
                                <span>{searchMeta.suggestedAlternative.label}</span>
                                <ArrowRight className="w-3.5 h-3.5 text-primary" />
                            </Link>
                        )}
                        <a
                            href={whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={buttonClass('primary', 'sm')}
                        >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Pedir bajo encargo</span>
                        </a>
                    </div>
                </div>
            )}

            {!loading && hasCorrections && searchMeta?.correctedTerms && (
                <div className="mb-5 px-4 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.08] inline-flex items-center gap-2 text-xs text-neutral-300">
                    <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span>
                        Mostrando resultados para{" "}
                        <strong className="text-white">
                            {searchMeta.correctedTerms.map((c) => c.to).join(", ")}
                        </strong>
                    </span>
                </div>
            )}

            {/* 1. Loading Skeleton Inicial (Alta Fidelidad Apple / Sport Luxury) */}
            {loading && productos.length === 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
                    {[...Array(12)].map((_, i) => (
                        <div
                            key={i}
                            className="aspect-[4/5] bg-[#0c0e14] rounded-[1.6rem] md:rounded-[1.9rem] border border-white/[0.06] overflow-hidden relative animate-pulse p-4 flex flex-col justify-end"
                        >
                            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
                            <div className="w-1/2 h-3 bg-white/10 rounded mb-2" />
                            <div className="w-3/4 h-4 bg-white/15 rounded mb-2" />
                            <div className="w-1/3 h-4 bg-white/10 rounded" />
                        </div>
                    ))}
                </div>
            ) : productos.length === 0 ? (
                /* 2. Empty State Personalizado (con contexto de búsqueda y categoría) */
                <CatalogEmptyState
                    queryParam={queryParam}
                    isShoeCategory={isShoeCategory}
                    hasFilters={hasFilters}
                    onClearFilters={onClearFilters}
                />
            ) : (
                /* 3. Grid de Productos con Inserciones Editoriales Bento */
                <>
                    {previousHref && (
                        <div className="flex justify-center mb-6">
                            <Link href={previousHref} className={buttonClass('secondary')}>
                                <ArrowUp className="w-4 h-4" aria-hidden="true" />
                                Ver los anteriores
                            </Link>
                        </div>
                    )}
                    <div
                        aria-busy={loading}
                        className={`grid grid-flow-dense grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6 transition-opacity duration-150 ${
                            loading ? "opacity-40 pointer-events-none" : ""
                        }`}
                    >
                        {productos.map((item, index) => {
                            const position = index + 1;

                            return (
                                <React.Fragment key={item.id}>
                                    <div className="h-full">
                                        <ProductCard
                                            item={item}
                                            priority={index < 4}
                                            topSeller={topSellerIds.includes(item.id)}
                                            liveMatch={liveMatches[item.team_id] ?? null}
                                        />
                                    </div>

                                    {position === VERSIONS_NOTE_AFTER && productos.length > VERSIONS_NOTE_AFTER && !isShoeCategory && (
                                        <VersionsNote details={productDetails} />
                                    )}
                                    {position === Math.min(ASK_NOTE_AFTER, productos.length) && (
                                        <AskForModelNote isShoeCategory={isShoeCategory} />
                                    )}
                                </React.Fragment>
                            );
                        })}
                    </div>

                    {/* 4. Botón Cargar Más */}
                    {lastPosition < totalProducts && (
                        <div className="flex flex-col items-center justify-center mt-10 pb-8">
                            <span className="text-xs text-neutral-400 mb-3 font-medium">
                                {firstPosition > 1 ? `Del ${firstPosition} al ${lastPosition}` : `Mostrando ${lastPosition}`} de{" "}
                                {totalProducts} modelos
                            </span>
                            <Link
                                href={nextHref}
                                prefetch={false}
                                data-in-page
                                aria-busy={loadingMore}
                                onClick={(event) => {
                                    // Clic normal: se suman a la lista. Otra pestaña o buscador: la página siguiente
                                    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
                                    event.preventDefault();
                                    if (!loadingMore) onLoadMore();
                                }}
                                className={buttonClass('secondary')}
                            >
                                {loadingMore ? "Cargando…" : "Ver más modelos"}
                                {!loadingMore && <ArrowDown className="w-4 h-4" aria-hidden="true" />}
                            </Link>
                        </div>
                    )}
                </>
            )}
        </section>
    );
}
