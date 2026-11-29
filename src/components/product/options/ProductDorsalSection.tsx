'use client';

import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence, useReducedMotion } from '@/lib/motion';
import { ChevronDown, Sparkles, CheckCircle2 } from 'lucide-react';
import { SelectedOption } from '@/types/productCustomizer';
import FluidSegmentedControl, { FluidSegmentOption } from './FluidSegmentedControl';
import {
    APPLE_SPRING_CRITICALLY_DAMPED,
    triggerHapticDetent,
} from './size-selector/applePhysics';

interface ProductDorsalSectionProps {
    parches?: { id: string; label: string }[];
    patchStepNum: number | null;
    parcheSeleccionado: SelectedOption | null;
    setParcheSeleccionado: (p: SelectedOption | null) => void;
    allowsCustomization: boolean;
    dorsales?: { id: string; jugador: string; numero: string }[];
    quiereDorsal: boolean;
    setQuiereDorsal: (val: boolean) => void;
    modoDorsal: string;
    setModoDorsal: (val: string) => void;
    jugadorSeleccionado: { id: string; numero: string; nombre: string } | null;
    setJugadorSeleccionado: (j: { id: string; numero: string; nombre: string } | null) => void;
    numeroPersonalizado: string;
    setNumeroPersonalizado: (val: string) => void;
    nombrePersonalizado: string;
    setNombrePersonalizado: (val: string) => void;
}

const NONE_PATCH_VALUE = '__none__';

// Contraste estricto de diseño:
// - Izquierda (OFF / Base): reposado oscuro neutro (comunica "sin agregar")
// - Derecha (ON / Activo): blanco sólido alto contraste (comunica "activado")
const OFF_PILL_CLASS = 'bg-white/[0.11] border border-white/15 shadow-none';
const OFF_TEXT_CLASS = 'text-white/75';
const ON_PILL_CLASS =
    'bg-white shadow-[0_6px_18px_rgba(255,255,255,0.22),0_1px_2px_rgba(0,0,0,0.45)]';
const ON_TEXT_CLASS = 'text-black';

export default function ProductDorsalSection({
    parches,
    parcheSeleccionado,
    setParcheSeleccionado,
    allowsCustomization,
    dorsales,
    quiereDorsal,
    setQuiereDorsal,
    modoDorsal,
    setModoDorsal,
    jugadorSeleccionado,
    setJugadorSeleccionado,
    numeroPersonalizado,
    setNumeroPersonalizado,
    nombrePersonalizado,
    setNombrePersonalizado,
}: ProductDorsalSectionProps) {
    const prefersReducedMotion = useReducedMotion();
    const hasPatches = Boolean(parches && parches.length > 0);
    const hasAnyCustomization = hasPatches || allowsCustomization;

    const [isExpanded, setIsExpanded] = useState<boolean>(
        Boolean(quiereDorsal || parcheSeleccionado)
    );

    useEffect(() => {
        if (quiereDorsal || parcheSeleccionado) {
            setIsExpanded(true);
        }
    }, [quiereDorsal, parcheSeleccionado]);

    // Izquierda/Arriba = Sin parche (OFF neutro) | Derecha/Abajo = Parches activos (ON blanco alto contraste)
    const patchOptions: FluidSegmentOption<string>[] = useMemo(() => {
        if (!parches || parches.length === 0) return [];
        return [
            {
                value: NONE_PATCH_VALUE,
                label: 'Sin parche',
                activePillClassName: OFF_PILL_CLASS,
                activeTextClassName: OFF_TEXT_CLASS,
                isOffOption: true,
            },
            ...parches.map((p) => ({
                value: p.id,
                label: p.label,
                activePillClassName: ON_PILL_CLASS,
                activeTextClassName: ON_TEXT_CLASS,
            })),
        ];
    }, [parches]);

    // Si hay 3+ parches o alguno excede 16 caracteres (ej. "Campeón UEFA Champions League + ..."),
    // cambia a lista vertical fluida a ancho completo para garantizar 100% de legibilidad sin cortar texto.
    const useVerticalPatches = useMemo(() => {
        if (!parches || parches.length === 0) return false;
        return parches.length > 2 || parches.some((p) => p.label.trim().length > 16);
    }, [parches]);

    if (!hasAnyCustomization) return null;

    const hasPlayers = (dorsales?.filter((d) => d.jugador !== 'Personalizado')?.length || 0) > 0;

    const handleNumeroChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value.replace(/\D/g, '');
        if (parseInt(val, 10) <= 99 || val === '') setNumeroPersonalizado(val);
    };

    const handleNombreChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value.toUpperCase().slice(0, 12);
        setNombrePersonalizado(val);
    };

    const titleText =
        allowsCustomization && hasPatches
            ? 'Personalizar dorsal y parches'
            : allowsCustomization
            ? 'Personalizar dorsal y nombre'
            : 'Parches de competencia';

    const activeParts: string[] = [];
    if (parcheSeleccionado) activeParts.push(parcheSeleccionado.label);
    if (quiereDorsal) {
        if (modoDorsal === 'jugador' && jugadorSeleccionado) {
            activeParts.push(
                `${jugadorSeleccionado.numero ? `#${jugadorSeleccionado.numero} ` : ''}${jugadorSeleccionado.nombre}`
            );
        } else if (modoDorsal === 'personalizado' && (nombrePersonalizado || numeroPersonalizado)) {
            activeParts.push(
                `${numeroPersonalizado ? `#${numeroPersonalizado} ` : ''}${nombrePersonalizado}`.trim()
            );
        } else {
            activeParts.push('Con dorsal');
        }
    }
    const hasActiveConfig = activeParts.length > 0;

    // Consistencia espacial idéntica a Parches:
    // Izquierda = Sin dorsal (OFF neutro) | Derecha = Con dorsal (ON blanco alto contraste)
    const dorsalToggleOptions: FluidSegmentOption<'no' | 'yes'>[] = [
        {
            value: 'no',
            label: 'Sin dorsal',
            activePillClassName: OFF_PILL_CLASS,
            activeTextClassName: OFF_TEXT_CLASS,
        },
        {
            value: 'yes',
            label: 'Con dorsal',
            activePillClassName: ON_PILL_CLASS,
            activeTextClassName: ON_TEXT_CLASS,
        },
    ];

    const dorsalModeOptions: FluidSegmentOption<'jugador' | 'personalizado'>[] = [
        {
            value: 'jugador',
            label: 'Jugador del plantel',
        },
        {
            value: 'personalizado',
            label: 'Tu nombre y número',
        },
    ];

    return (
        <div className="rounded-2xl bg-gradient-to-br from-[#14151c]/90 via-[#0e0f14]/90 to-black/90 backdrop-blur-2xl border border-white/[0.09] shadow-[0_10px_28px_rgba(0,0,0,0.4)] relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />

            {/* Fila Compacta Interactiva */}
            <button
                type="button"
                onClick={() => {
                    triggerHapticDetent(5);
                    setIsExpanded((prev) => !prev);
                }}
                aria-expanded={isExpanded}
                className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-white/[0.03] active:scale-[0.99] transition-all cursor-pointer"
            >
                <div className="flex items-center gap-3 min-w-0">
                    <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border transition-colors ${
                            hasActiveConfig
                                ? 'bg-white text-black border-white shadow-sm'
                                : 'bg-white/[0.05] border-white/10 text-amber-400'
                        }`}
                    >
                        {hasActiveConfig ? (
                            <CheckCircle2 className="w-4 h-4" />
                        ) : (
                            <Sparkles className="w-4 h-4" />
                        )}
                    </div>
                    <div className="min-w-0">
                        <span className="block text-xs sm:text-[13px] font-extrabold text-white leading-tight truncate">
                            {titleText}
                        </span>
                        {hasActiveConfig ? (
                            <span className="block text-[11px] font-semibold text-white/85 truncate mt-0.5">
                                {activeParts.join(' · ')}
                            </span>
                        ) : (
                            <span className="block text-[11px] font-medium text-amber-400/90 mt-0.5">
                                Sin costo extra · Opcional
                            </span>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                    <span className="hidden sm:inline text-[10px] font-bold uppercase tracking-wider text-white/50">
                        {isExpanded ? 'Ocultar' : 'Elegir'}
                    </span>
                    <ChevronDown
                        className={`w-4 h-4 text-white/60 transition-transform duration-200 ${
                            isExpanded ? 'rotate-180 text-white' : ''
                        }`}
                    />
                </div>
            </button>

            {/* Contenido Expandible */}
            <AnimatePresence initial={false}>
                {isExpanded && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={
                            prefersReducedMotion
                                ? { duration: 0.15 }
                                : APPLE_SPRING_CRITICALLY_DAMPED
                        }
                        className="overflow-hidden"
                    >
                        <div className="px-4 pb-4 pt-3 border-t border-white/[0.07] space-y-4">
                            {/* 1. Parches: Izquierda = Sin parche (OFF) → Derecha = Parches (ON blanco) */}
                            {hasPatches && parches && (
                                <div className="space-y-2">
                                    <span className="block text-[11px] font-bold uppercase tracking-wider text-white/60">
                                        Parches de competencia
                                    </span>
                                    <FluidSegmentedControl
                                        ariaLabel="Parches de competencia"
                                        options={patchOptions}
                                        value={parcheSeleccionado?.id || NONE_PATCH_VALUE}
                                        orientation={useVerticalPatches ? 'vertical' : 'horizontal'}
                                        size="sm"
                                        onChange={(val) => {
                                            if (val === NONE_PATCH_VALUE) {
                                                setParcheSeleccionado(null);
                                            } else {
                                                const found = parches.find((p) => p.id === val) || null;
                                                setParcheSeleccionado(found);
                                            }
                                        }}
                                    />
                                </div>
                            )}

                            {/* 2. Dorsal: Izquierda = Sin dorsal (OFF) → Derecha = Con dorsal (ON blanco) */}
                            {allowsCustomization && (
                                <div className="space-y-3">
                                    <span className="block text-[11px] font-bold uppercase tracking-wider text-white/60">
                                        Estampado de dorsal
                                    </span>

                                    <FluidSegmentedControl<'no' | 'yes'>
                                        ariaLabel="Estampado de dorsal"
                                        options={dorsalToggleOptions}
                                        value={quiereDorsal ? 'yes' : 'no'}
                                        onChange={(next) => {
                                            if (next === 'yes') {
                                                setQuiereDorsal(true);
                                                setModoDorsal(
                                                    hasPlayers ? 'jugador' : 'personalizado'
                                                );
                                            } else {
                                                setQuiereDorsal(false);
                                                setModoDorsal('');
                                                setJugadorSeleccionado(null);
                                                setNombrePersonalizado('');
                                                setNumeroPersonalizado('');
                                            }
                                        }}
                                    />

                                    <AnimatePresence initial={false}>
                                        {quiereDorsal && (
                                            <motion.div
                                                initial={{ opacity: 0, height: 0 }}
                                                animate={{ opacity: 1, height: 'auto' }}
                                                exit={{ opacity: 0, height: 0 }}
                                                transition={
                                                    prefersReducedMotion
                                                        ? { duration: 0.14 }
                                                        : APPLE_SPRING_CRITICALLY_DAMPED
                                                }
                                                className="space-y-3 overflow-hidden"
                                            >
                                                {hasPlayers && (
                                                    <FluidSegmentedControl<'jugador' | 'personalizado'>
                                                        ariaLabel="Modo de dorsal"
                                                        options={dorsalModeOptions}
                                                        value={
                                                            modoDorsal === 'personalizado'
                                                                ? 'personalizado'
                                                                : 'jugador'
                                                        }
                                                        size="sm"
                                                        onChange={(mode) => setModoDorsal(mode)}
                                                    />
                                                )}

                                                <AnimatePresence mode="wait" initial={false}>
                                                    {modoDorsal === 'jugador' && hasPlayers && (
                                                        <motion.div
                                                            key="mode-player"
                                                            initial={{ opacity: 0, y: 4 }}
                                                            animate={{ opacity: 1, y: 0 }}
                                                            exit={{ opacity: 0, y: -4 }}
                                                            transition={{ duration: 0.16 }}
                                                        >
                                                            <select
                                                                value={
                                                                    jugadorSeleccionado
                                                                        ? jugadorSeleccionado.id
                                                                        : ''
                                                                }
                                                                onChange={(e) => {
                                                                    triggerHapticDetent(6);
                                                                    const selectedPlayer =
                                                                        dorsales?.find(
                                                                            (d) =>
                                                                                d.id ===
                                                                                e.target.value
                                                                        );
                                                                    if (selectedPlayer) {
                                                                        setJugadorSeleccionado({
                                                                            id: selectedPlayer.id,
                                                                            numero: selectedPlayer.numero,
                                                                            nombre: selectedPlayer.jugador,
                                                                        });
                                                                    } else {
                                                                        setJugadorSeleccionado(
                                                                            null
                                                                        );
                                                                    }
                                                                }}
                                                                className="w-full bg-black/60 backdrop-blur-xl border border-white/15 focus:border-white/40 focus:ring-1 focus:ring-white/20 rounded-xl px-4 py-3 text-sm font-bold text-white outline-none transition-all cursor-pointer"
                                                            >
                                                                <option
                                                                    value=""
                                                                    className="bg-[#121318]"
                                                                >
                                                                    Elegí una estrella del equipo...
                                                                </option>
                                                                {dorsales
                                                                    ?.filter(
                                                                        (d) =>
                                                                            d.jugador !==
                                                                            'Personalizado'
                                                                    )
                                                                    .map((d) => (
                                                                        <option
                                                                            key={d.id}
                                                                            value={d.id}
                                                                            className="bg-[#121318]"
                                                                        >
                                                                            {d.numero
                                                                                ? `${d.numero}. ${d.jugador}`
                                                                                : d.jugador}
                                                                        </option>
                                                                    ))}
                                                            </select>
                                                        </motion.div>
                                                    )}

                                                    {modoDorsal === 'personalizado' && (
                                                        <motion.div
                                                            key="mode-custom"
                                                            initial={{ opacity: 0, y: 4 }}
                                                            animate={{ opacity: 1, y: 0 }}
                                                            exit={{ opacity: 0, y: -4 }}
                                                            transition={{ duration: 0.16 }}
                                                            className="flex items-end gap-2.5"
                                                        >
                                                            <div className="flex-1 min-w-0">
                                                                <label
                                                                    htmlFor="nombre-dorsal"
                                                                    className="block text-[10px] font-bold uppercase tracking-wider text-white/50 mb-1"
                                                                >
                                                                    Nombre o apodo en la espalda
                                                                </label>
                                                                <input
                                                                    id="nombre-dorsal"
                                                                    type="text"
                                                                    placeholder="EJ. PALMA"
                                                                    value={nombrePersonalizado}
                                                                    onChange={handleNombreChange}
                                                                    className="w-full bg-black/60 backdrop-blur-xl border border-white/15 focus:border-white/40 focus:ring-1 focus:ring-white/20 rounded-xl px-3.5 py-2.5 font-mono font-bold text-sm text-white outline-none uppercase tracking-wider transition-all placeholder:text-white/25"
                                                                />
                                                            </div>

                                                            <div className="w-16 shrink-0">
                                                                <label
                                                                    htmlFor="numero-dorsal"
                                                                    className="block text-[10px] font-bold uppercase tracking-wider text-white/50 mb-1 text-center"
                                                                >
                                                                    Dorsal
                                                                </label>
                                                                <input
                                                                    id="numero-dorsal"
                                                                    type="text"
                                                                    placeholder="10"
                                                                    value={numeroPersonalizado}
                                                                    onChange={handleNumeroChange}
                                                                    maxLength={2}
                                                                    className="w-full bg-black/60 backdrop-blur-xl border border-white/15 focus:border-white/40 focus:ring-1 focus:ring-white/20 rounded-xl px-2 py-2.5 text-center font-mono font-black text-lg text-white outline-none transition-all placeholder:text-white/25"
                                                                />
                                                            </div>
                                                        </motion.div>
                                                    )}
                                                </AnimatePresence>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
