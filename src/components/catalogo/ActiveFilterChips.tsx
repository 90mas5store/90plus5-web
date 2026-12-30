'use client';

import { X } from 'lucide-react';
import { activeFilterKeys, withoutFilters, type CatalogFilters } from '@/lib/catalog/filters';
import { filterLabel } from '@/lib/catalog/filterOptions';

interface ActiveFilterChipsProps {
    filters: CatalogFilters;
    onFiltersChange: (filters: CatalogFilters) => void;
}

/** Filtros elegidos: tocar uno lo quita. La liga, el equipo y la búsqueda ya se ven en el título. */
export default function ActiveFilterChips({ filters, onFiltersChange }: ActiveFilterChipsProps) {
    const activeKeys = activeFilterKeys(filters);
    if (activeKeys.length === 0) return null;

    return (
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 mt-1 flex items-center gap-3">
            <ul aria-label="Filtros activos" className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto scrollbar-none">
                {activeKeys.map((key) => {
                    const label = filterLabel(key, filters[key] ?? '', filters.gender);
                    return (
                        <li key={key} className="shrink-0">
                            {/* El botón mide 44 px de alto aunque la etiqueta se vea más baja */}
                            <button
                                type="button"
                                onClick={() => onFiltersChange({ ...filters, [key]: null })}
                                aria-label={`Quitar ${label}`}
                                className="group flex h-11 items-center cursor-pointer transition-transform active:scale-95"
                            >
                                <span className="flex h-8 items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 text-xs font-semibold text-white transition-colors group-hover:bg-white/[0.12]">
                                    {label}
                                    <X className="h-3.5 w-3.5 text-white/60 group-hover:text-white" aria-hidden="true" />
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ul>
            {activeKeys.length > 1 && (
                <button
                    type="button"
                    onClick={() => onFiltersChange(withoutFilters(filters))}
                    className="h-11 shrink-0 text-xs font-semibold text-neutral-300 transition-colors hover:text-white cursor-pointer"
                >
                    Limpiar todo
                </button>
            )}
        </div>
    );
}
