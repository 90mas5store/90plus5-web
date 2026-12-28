'use client';

import { useState, useId } from 'react';
import { motion, AnimatePresence, useReducedMotion } from '@/lib/motion';
import { Ruler, LayoutGrid, SlidersHorizontal, Check } from 'lucide-react';
import { SelectedOption } from '@/types/productCustomizer';
import { ShoeSizeSystem, convertShoeSizeLabel } from '@/lib/utils/shoeSizes';
import FluidSizeScrubberDock from './size-selector/FluidSizeScrubberDock';
import { SIZE_SELECTOR_ID } from './sizeSelectorAnchor';
import ShoePrecisionDial from './size-selector/ShoePrecisionDial';
import { APPLE_SPRING_CRITICALLY_DAMPED, triggerHapticDetent } from './size-selector/applePhysics';

interface ProductSizeSelectorProps {
    visibleTallas: { id: string; label: string; additional_cost?: number }[];
    stepLabel: string;
    tallaSeleccionada: SelectedOption | null;
    onSelectTalla: (talla: SelectedOption) => void;
    onOpenRecommender: () => void;
    isShoe: boolean;
    shoeUnit: ShoeSizeSystem;
    onShoeUnitChange: (unit: ShoeSizeSystem) => void;
    gender?: string | null;
    brandName?: string | null;
    hasEmptySizesForVersion: boolean;
    /** Se intentó agregar al pedido sin elegir talla. */
    sizeMissing?: boolean;
}

export default function ProductSizeSelector({
    visibleTallas,
    stepLabel,
    tallaSeleccionada,
    onSelectTalla,
    onOpenRecommender,
    isShoe,
    shoeUnit,
    onShoeUnitChange,
    gender,
    brandName,
    hasEmptySizesForVersion,
    sizeMissing = false,
}: ProductSizeSelectorProps) {
    const prefersReducedMotion = useReducedMotion();
    const scopeId = useId();
    const unitPillLayoutId = `shoe-unit-pill-${scopeId}`;

    // En tenis con 4+ tallas abrimos por defecto el Dial de Precisión iOS, con opción de alternar a Matriz
    const [shoeViewMode, setShoeViewMode] = useState<'dial' | 'grid'>('dial');
    const useShoeDial = isShoe && visibleTallas.length >= 4 && shoeViewMode === 'dial';

    const selectedShoeConv =
        isShoe && !useShoeDial && tallaSeleccionada
            ? convertShoeSizeLabel(tallaSeleccionada.label, shoeUnit, gender, brandName)
            : null;

    return (
        <div id={SIZE_SELECTOR_ID} className="space-y-2.5 scroll-mt-32">
            {/* Encabezado limpio en una sola fila */}
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-bold uppercase tracking-wider text-white/60 truncate">
                        {stepLabel}
                    </span>

                    {/* Switch US | EU con cápsula deslizante física Apple */}
                    {isShoe && (
                        <div
                            role="group"
                            aria-label="Sistema de numeración de calzado"
                            className="relative inline-flex items-center bg-black/60 p-0.5 rounded-lg border border-white/10 shrink-0"
                        >
                            {(['US', 'EU'] as const).map((sys) => {
                                const active = shoeUnit === sys;
                                return (
                                    <button
                                        key={sys}
                                        type="button"
                                        aria-pressed={active}
                                        onClick={() => {
                                            if (shoeUnit !== sys) {
                                                triggerHapticDetent(5);
                                                onShoeUnitChange(sys);
                                            }
                                        }}
                                        className={`relative px-2.5 py-0.5 rounded-md text-xs font-black transition-colors cursor-pointer ${active ? 'text-black' : 'text-white/55 hover:text-white'
                                            }`}
                                    >
                                        {active && (
                                            <motion.span
                                                layoutId={unitPillLayoutId}
                                                transition={
                                                    prefersReducedMotion
                                                        ? { duration: 0.1 }
                                                        : APPLE_SPRING_CRITICALLY_DAMPED
                                                }
                                                className="absolute inset-0 rounded-md bg-white shadow-sm pointer-events-none"
                                            />
                                        )}
                                        <span className="relative z-10">{sys}</span>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Controles utilitarios discretos (sin píldoras con borde) */}
                <div className="flex items-center gap-3 shrink-0">
                    {isShoe && visibleTallas.length >= 4 && (
                        <button
                            type="button"
                            onClick={() => {
                                triggerHapticDetent(5);
                                setShoeViewMode((m) => (m === 'dial' ? 'grid' : 'dial'));
                            }}
                            title={
                                shoeViewMode === 'dial'
                                    ? 'Ver todas las tallas en matriz'
                                    : 'Volver al dial deslizante'
                            }
                            aria-label={
                                shoeViewMode === 'dial'
                                    ? 'Ver todas las tallas en matriz'
                                    : 'Volver al dial deslizante'
                            }
                            className="inline-flex items-center gap-1 py-1 text-xs font-semibold text-white/55 hover:text-white transition-colors cursor-pointer active:scale-95"
                        >
                            {shoeViewMode === 'dial' ? (
                                <>
                                    <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                                    <span className="hidden sm:inline">Todas</span>
                                </>
                            ) : (
                                <>
                                    <SlidersHorizontal className="w-3.5 h-3.5 text-primary shrink-0" />
                                    <span className="hidden sm:inline">Dial</span>
                                </>
                            )}
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={onOpenRecommender}
                        className="inline-flex items-center gap-1 py-1 text-xs font-semibold text-white/65 hover:text-white transition-colors cursor-pointer active:scale-95 whitespace-nowrap group"
                    >
                        <Ruler className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span>{isShoe ? 'Guía US · EU' : 'Guía de tallas'}</span>
                    </button>
                </div>
            </div>

            {/* Selector Físico Interactivo */}
            {!hasEmptySizesForVersion ? (
                <AnimatePresence mode="wait" initial={false}>
                    {useShoeDial ? (
                        <motion.div
                            key="shoe-dial"
                            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
                            transition={{ duration: 0.18 }}
                        >
                            <ShoePrecisionDial
                                visibleTallas={visibleTallas}
                                tallaSeleccionada={tallaSeleccionada}
                                onSelectTalla={onSelectTalla}
                                shoeUnit={shoeUnit}
                                gender={gender}
                                brandName={brandName}
                            />
                        </motion.div>
                    ) : (
                        <motion.div
                            key="scrubber-dock"
                            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
                            transition={{ duration: 0.18 }}
                        >
                            <FluidSizeScrubberDock
                                visibleTallas={visibleTallas}
                                tallaSeleccionada={tallaSeleccionada}
                                onSelectTalla={onSelectTalla}
                                isShoe={isShoe}
                                shoeUnit={shoeUnit}
                                gender={gender}
                                brandName={brandName}
                            />
                        </motion.div>
                    )}
                </AnimatePresence>
            ) : (
                <p className="text-xs text-red-400 italic py-2">
                    No hay tallas disponibles en este momento.
                </p>
            )}

            {sizeMissing && !hasEmptySizesForVersion && (
                <p role="alert" className="text-xs font-semibold text-amber-400">
                    Elegí tu talla para continuar.
                </p>
            )}

            {/* Confirmación contextual limpia en tipografía pura (sin subcaja) */}
            {selectedShoeConv && selectedShoeConv.isShoeNumeric && (
                <div className="flex items-center justify-between gap-2 pt-0.5 text-xs text-white/55">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>Equivalencia</span>
                    </span>
                    <span className="font-mono font-bold text-white/90 tabular-nums">
                        {selectedShoeConv.usLabel} US · {selectedShoeConv.euLabel} EU
                        {selectedShoeConv.cm ? ` · ${selectedShoeConv.cm} cm` : ''}
                    </span>
                </div>
            )}
        </div>
    );
}
