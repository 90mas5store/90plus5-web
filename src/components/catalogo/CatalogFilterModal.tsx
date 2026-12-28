"use client";

import { useModalDialog } from "@/hooks/useModalDialog";
import { m as motion, AnimatePresence } from "@/lib/motion";
import { X, RotateCcw } from "lucide-react";
import { CatalogFilters } from "@/lib/catalog/filters";
import { priceRangeLabel } from "@/lib/catalog/priceRanges";
import { buttonClass } from "@/lib/ui/button";

interface CatalogFilterModalProps {
    isOpen: boolean;
    onClose: () => void;
    filters: CatalogFilters;
    onFiltersChange: (newFilters: CatalogFilters) => void;
    showGender?: boolean;
    availableSeasons?: string[];
    priceRanges?: string[];
    totalProducts?: number;
}

const GENDER_OPTIONS = [
    { value: null, label: "Todos" },
    { value: "man", label: "Hombre" },
    { value: "woman", label: "Mujer" },
    { value: "kid", label: "Niños" },
];

interface OptionGroupProps {
    title: string;
    options: { value: string | null; label: string }[];
    selected: string | null | undefined;
    onSelect: (value: string | null) => void;
}

/** Un criterio con sus opciones: todas se ven igual y solo resalta la elegida. */
function OptionGroup({ title, options, selected, onSelect }: OptionGroupProps) {
    return (
        <div role="group" aria-label={title}>
            <p className="text-sm font-bold text-white mb-3">{title}</p>
            <div className="grid grid-cols-2 gap-2">
                {options.map(({ value, label }) => {
                    const isSelected = (selected ?? null) === value;
                    return (
                        <button
                            key={label}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => onSelect(value)}
                            className={`px-3 py-3 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                                isSelected ? "bg-white text-black" : "bg-white/[0.06] text-white/80 hover:bg-white/[0.1]"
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

export default function CatalogFilterModal({
    isOpen,
    onClose,
    filters,
    onFiltersChange,
    showGender = true,
    availableSeasons = [],
    priceRanges = [],
    totalProducts,
}: CatalogFilterModalProps) {
    const dialogRef = useModalDialog<HTMLDivElement>(isOpen, onClose);

    const activeFilterCount = [filters.gender, filters.priceRange, filters.season, filters.size].filter(Boolean).length;

    const handleReset = () => {
        onFiltersChange({
            ...filters,
            gender: null,
            priceRange: null,
            season: null,
            size: null,
        });
    };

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
                            
                            {showGender && (
                                <OptionGroup
                                    title="Para quién"
                                    options={GENDER_OPTIONS}
                                    selected={filters.gender}
                                    onSelect={(gender) => onFiltersChange({ ...filters, gender })}
                                />
                            )}
                            {priceRanges.length > 0 && (
                                <OptionGroup
                                    title="Precio"
                                    options={[
                                        { value: null, label: "Cualquiera" },
                                        ...priceRanges.map((range) => ({ value: range, label: priceRangeLabel(range) })),
                                    ]}
                                    selected={filters.priceRange}
                                    onSelect={(priceRange) => onFiltersChange({ ...filters, priceRange })}
                                />
                            )}
                            {availableSeasons.length > 0 && (
                                <OptionGroup
                                    title="Temporada"
                                    options={[
                                        { value: null, label: "Todas" },
                                        ...availableSeasons.map((season) => ({ value: season, label: season })),
                                    ]}
                                    selected={filters.season}
                                    onSelect={(season) => onFiltersChange({ ...filters, season })}
                                />
                            )}
                        </div>

                        {/* 🌟 Footer con Botón Aplicar y Reset */}
                        <div className="p-5 border-t border-white/[0.08] bg-[#07080a]/90 backdrop-blur-md flex items-center gap-3">
                            {activeFilterCount > 0 && (
                                <button
                                    onClick={handleReset}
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
