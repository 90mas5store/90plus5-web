"use client";

import { useModalDialog } from "@/hooks/useModalDialog";
import { m as motion, AnimatePresence } from "@/lib/motion";
import { X, RotateCcw } from "lucide-react";
import { activeFilterKeys, withoutFilters, type CatalogFilters } from "@/lib/catalog/filters";
import { filterOptions, priceOptions, type FilterOption, type FilterRow } from "@/lib/catalog/filterOptions";
import { buttonClass } from "@/lib/ui/button";

interface CatalogFilterModalProps {
    isOpen: boolean;
    onClose: () => void;
    filters: CatalogFilters;
    onFiltersChange: (newFilters: CatalogFilters) => void;
    /** Datos de lo que se está viendo; null mientras llegan */
    rows: FilterRow[] | null;
    priceRanges?: string[];
    totalProducts?: number;
}

interface OptionGroupProps {
    title: string;
    options: FilterOption[];
    selected: string | null;
    onSelect: (value: string | null) => void;
}

/** Un criterio con sus opciones. Tocar la elegida la quita. */
function OptionGroup({ title, options, selected, onSelect }: OptionGroupProps) {
    if (options.length === 0) return null;
    return (
        <div role="group" aria-label={title}>
            <p className="text-sm font-bold text-white mb-3">{title}</p>
            <div className="grid grid-cols-2 gap-2">
                {options.map(({ value, label, disabled }) => {
                    const isSelected = selected === value;
                    return (
                        <button
                            key={value}
                            type="button"
                            aria-pressed={isSelected}
                            disabled={disabled && !isSelected}
                            onClick={() => onSelect(isSelected ? null : value)}
                            className={`px-3 py-3 rounded-xl text-sm font-semibold transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                                isSelected ? "bg-white text-black" : "bg-white/[0.06] text-white/80 enabled:hover:bg-white/[0.1]"
                            }`}
                        >
                            {label}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

/** Los colores se eligen por su muestra; el nombre va debajo para no depender solo del color. */
function ColorGroup({ title, options, selected, onSelect }: OptionGroupProps) {
    if (options.length === 0) return null;
    return (
        <div role="group" aria-label={title}>
            <p className="text-sm font-bold text-white mb-3">{title}</p>
            <div className="grid grid-cols-4 gap-x-1 gap-y-3">
                {options.map(({ value, label, hex, disabled }) => {
                    const isSelected = selected === value;
                    return (
                        <button
                            key={value}
                            type="button"
                            aria-pressed={isSelected}
                            disabled={disabled && !isSelected}
                            onClick={() => onSelect(isSelected ? null : value)}
                            className={`flex flex-col items-center gap-2 py-1 text-xs leading-tight transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                                isSelected ? "font-bold text-white" : "text-white/70 enabled:hover:text-white"
                            }`}
                        >
                            <span
                                aria-hidden="true"
                                style={{ backgroundColor: hex }}
                                className={`w-9 h-9 rounded-full border border-white/25 ${
                                    isSelected ? "ring-2 ring-white ring-offset-2 ring-offset-[#0c0e14]" : ""
                                }`}
                            />
                            {label}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

function LoadingGroups() {
    return (
        <div role="status" aria-label="Cargando filtros" className="space-y-3 animate-pulse">
            {[...Array(4)].map((_, i) => (
                <div key={i} className="h-11 rounded-xl bg-white/[0.06]" />
            ))}
        </div>
    );
}

export default function CatalogFilterModal({
    isOpen,
    onClose,
    filters,
    onFiltersChange,
    rows,
    priceRanges = [],
    totalProducts,
}: CatalogFilterModalProps) {
    const dialogRef = useModalDialog<HTMLDivElement>(isOpen, onClose);

    const set = (patch: Partial<CatalogFilters>) => onFiltersChange({ ...filters, ...patch });

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[90] flex justify-end">
                    {/* Backdrop oscuro con blur Apple */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
                        aria-hidden="true"
                    />

                    {/* Sheet lateral deslizante */}
                    <motion.div
                        ref={dialogRef}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="catalog-filters-title"
                        tabIndex={-1}
                        initial={{ x: "100%" }}
                        animate={{ x: 0 }}
                        exit={{ x: "100%" }}
                        transition={{ type: "spring", damping: 30, stiffness: 300 }}
                        className="relative w-full max-w-md bg-[#0c0e14] border-l border-white/10 shadow-2xl flex flex-col h-full z-10 text-white outline-none"
                    >
                        {/* 🌟 Header del Modal */}
                        <div className="flex items-center justify-between px-6 py-5 border-b border-white/[0.08] bg-[#07080a]/80 backdrop-blur-md">
                            <div className="flex items-center gap-2.5">
                                <div>
                                    <h2 id="catalog-filters-title" className="text-base font-bold text-white leading-tight">Filtros</h2>
                                </div>
                            </div>

                            <button
                                onClick={onClose}
                                className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-white/70 hover:text-white transition-colors cursor-pointer"
                                aria-label="Cerrar filtros"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* 🌟 Contenido escroleable de filtros */}
                        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-7">
                            {rows ? (
                                <>
                                    <ColorGroup
                                        title="Color"
                                        options={filterOptions("color", rows, filters)}
                                        selected={filters.color}
                                        onSelect={(color) => set({ color })}
                                    />
                                    <OptionGroup
                                        title="Equipación"
                                        options={filterOptions("kit", rows, filters)}
                                        selected={filters.kit}
                                        onSelect={(kit) => set({ kit })}
                                    />
                                    <OptionGroup
                                        title="Versión"
                                        options={filterOptions("version", rows, filters)}
                                        selected={filters.version}
                                        onSelect={(version) => set({ version })}
                                    />
                                    <OptionGroup
                                        title="Para quién"
                                        options={filterOptions("gender", rows, filters)}
                                        selected={filters.gender}
                                        onSelect={(gender) => set({ gender })}
                                    />
                                    <OptionGroup
                                        title="Precio"
                                        options={priceOptions(priceRanges, rows, filters)}
                                        selected={filters.priceRange}
                                        onSelect={(priceRange) => set({ priceRange })}
                                    />
                                    <OptionGroup
                                        title="Temporada"
                                        options={filterOptions("season", rows, filters)}
                                        selected={filters.season}
                                        onSelect={(season) => set({ season })}
                                    />
                                </>
                            ) : (
                                <LoadingGroups />
                            )}
                        </div>

                        {/* 🌟 Footer con Botón Aplicar y Reset */}
                        <div className="p-5 border-t border-white/[0.08] bg-[#07080a]/90 backdrop-blur-md flex items-center gap-3">
                            {activeFilterKeys(filters).length > 0 && (
                                <button
                                    onClick={() => onFiltersChange(withoutFilters(filters))}
                                    className="p-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white/70 hover:text-white transition-colors cursor-pointer"
                                    aria-label="Restablecer filtros"
                                >
                                    <RotateCcw className="w-4 h-4" />
                                </button>
                            )}
                            <button
                                onClick={onClose}
                                className={buttonClass('primary', 'md', 'flex-1')}
                            >
                                {typeof totalProducts === "number"
                                    ? `Ver ${totalProducts} ${totalProducts === 1 ? "modelo" : "modelos"}`
                                    : "Ver modelos"}
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
