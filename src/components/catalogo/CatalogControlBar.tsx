"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { SlidersHorizontal, ChevronDown } from "lucide-react";
import { activeFilterKeys, type CatalogFilters, type SortOption } from "@/lib/catalog/filters";
import { useFilterRows } from "@/hooks/useFilterRows";
import type { FilterRowsContext } from "@/lib/api/filterRows";

// Se descarga la primera vez que se abre
const CatalogFilterModal = dynamic(() => import("./CatalogFilterModal"), { ssr: false });

interface CatalogControlBarProps {
    filters: CatalogFilters;
    onFiltersChange: (filters: CatalogFilters) => void;
    totalProducts: number;
    /** Se están buscando los modelos del filtro u orden recién elegido */
    loading: boolean;
    /** Lo que se está viendo, antes de filtrar */
    context: FilterRowsContext;
    priceRanges?: string[];
}

export default function CatalogControlBar({
    filters,
    onFiltersChange,
    totalProducts,
    loading,
    context,
    priceRanges = [],
}: CatalogControlBarProps) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [wasOpened, setWasOpened] = useState(false);
    const rows = useFilterRows(context, wasOpened);

    // Contar cuántos filtros activos hay (sin contar sort)
    const activeFiltersCount = activeFilterKeys(filters).length;

    return (
        <>
            <div className="relative z-10 bg-[#07080a] border-y border-white/[0.08] py-2.5 transition-all">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
                    
                    {/* Contador de prendas o pares limpio */}
                    <div className="flex items-center gap-2">
                        <span aria-live="polite" className="text-xs sm:text-sm font-bold text-white tracking-tight">
                            {loading ? (
                                "Buscando…"
                            ) : (
                                <>
                                    {totalProducts}{" "}
                                    <span className="font-normal text-white/70">
                                        {totalProducts === 1 ? "modelo por encargo" : "modelos por encargo"}
                                    </span>
                                </>
                            )}
                        </span>
                    </div>

                    {/* Controles a la derecha: Selector de orden compacto + Botón Filtros */}
                    <div className="flex items-center gap-2.5 shrink-0">
                        {/* Dropdown compacto de ordenamiento (estilo Nike / Apple) */}
                        <div className="relative flex items-center">
                            <select
                                value={filters.sortBy}
                                onChange={(e) => onFiltersChange({ ...filters, sortBy: e.target.value as SortOption })}
                                className="appearance-none bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 text-white text-xs font-semibold rounded-full pl-3.5 pr-8 py-1.5 focus:outline-none focus:border-white/30 cursor-pointer transition-all"
                                aria-label="Ordenar productos"
                            >
                                <option value="relevance" className="bg-[#0c0e14] text-white">Relevancia</option>
                                <option value="top_sellers" className="bg-[#0c0e14] text-white">Más Vendidos</option>
                                <option value="newest" className="bg-[#0c0e14] text-white">Novedades</option>
                                <option value="price_asc" className="bg-[#0c0e14] text-white">Menor Precio</option>
                                <option value="price_desc" className="bg-[#0c0e14] text-white">Mayor Precio</option>
                                <option value="alphabetical" className="bg-[#0c0e14] text-white">A - Z</option>
                            </select>
                            <ChevronDown className="w-3.5 h-3.5 text-white/50 absolute right-2.5 pointer-events-none" />
                        </div>

                        {/* Botón Filtros */}
                        <button
                            onPointerDown={() => setWasOpened(true)}
                            onClick={() => {
                                setWasOpened(true);
                                setIsModalOpen(true);
                            }}
                            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all duration-200 active:scale-95 cursor-pointer ${
                                activeFiltersCount > 0
                                    ? "bg-primary text-white shadow-lg shadow-primary/25 border border-primary-light"
                                    : "bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white"
                            }`}
                            aria-label="Abrir filtros avanzados"
                        >
                            <SlidersHorizontal className="w-3.5 h-3.5" />
                            <span>Filtros</span>
                            {activeFiltersCount > 0 && (
                                <span className="w-4 h-4 rounded-full bg-white text-primary text-xs font-black flex items-center justify-center">
                                    {activeFiltersCount}
                                </span>
                            )}
                        </button>
                    </div>

                </div>
            </div>

            {/* Modal Drawer de Filtros */}
            {wasOpened && (
                <CatalogFilterModal
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    filters={filters}
                    onFiltersChange={onFiltersChange}
                    rows={rows}
                    priceRanges={priceRanges}
                    totalProducts={totalProducts}
                />
            )}
        </>
    );
}
