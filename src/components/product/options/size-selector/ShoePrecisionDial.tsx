'use client';

import { useRef, useState, useEffect, useMemo } from 'react';
import { motion, useMotionValue, animate, useReducedMotion } from '@/lib/motion';
import { ChevronLeft, ChevronRight, Check } from 'lucide-react';
import { SelectedOption } from '@/types/productCustomizer';
import { ShoeSizeSystem, convertShoeSizeLabel } from '@/lib/utils/shoeSizes';
import {
    APPLE_SPRING_CRITICALLY_DAMPED,
    projectMomentum,
    rubberband,
    triggerHapticDetent,
} from './applePhysics';

interface SizeItem {
    id: string;
    label: string;
    additional_cost?: number;
}

interface ShoePrecisionDialProps {
    visibleTallas: SizeItem[];
    tallaSeleccionada: SelectedOption | null;
    onSelectTalla: (talla: SelectedOption) => void;
    shoeUnit: ShoeSizeSystem;
    gender?: string | null;
    brandName?: string | null;
}

const ITEM_PITCH = 66;

export default function ShoePrecisionDial({
    visibleTallas,
    tallaSeleccionada,
    onSelectTalla,
    shoeUnit,
    gender,
    brandName,
}: ShoePrecisionDialProps) {
    const prefersReducedMotion = useReducedMotion();
    const count = visibleTallas.length;
    const minX = -(Math.max(0, count - 1) * ITEM_PITCH);

    // Índice inicial equilibrado (talla seleccionada o popular central ej. "9")
    const defaultIndex = useMemo(() => {
        const nineIdx = visibleTallas.findIndex((t) => t.label.trim() === '9');
        if (nineIdx >= 0) return nineIdx;
        return Math.floor(count / 2);
    }, [visibleTallas, count]);

    const selectedIdx = useMemo(
        () =>
            tallaSeleccionada
                ? visibleTallas.findIndex((t) => t.id === tallaSeleccionada.id)
                : -1,
        [visibleTallas, tallaSeleccionada]
    );

    const initialIndex = selectedIdx >= 0 ? selectedIdx : defaultIndex;
    const [focusedIdx, setFocusedIdx] = useState<number>(initialIndex);
    const [isDragging, setIsDragging] = useState(false);

    const x = useMotionValue(-initialIndex * ITEM_PITCH);
    const trackRef = useRef<HTMLDivElement | null>(null);
    const activeAnimRef = useRef<ReturnType<typeof animate> | null>(null);
    const lastDetentIdxRef = useRef<number>(initialIndex);

    const dragRef = useRef<{
        active: boolean;
        locked: boolean;
        pointerId: number | null;
        startClientX: number;
        startClientY: number;
        startX: number;
        samples: { x: number; t: number }[];
    }>({
        active: false,
        locked: false,
        pointerId: null,
        startClientX: 0,
        startClientY: 0,
        startX: 0,
        samples: [],
    });

    const clampIdx = (idx: number) => Math.max(0, Math.min(count - 1, idx));

    const snapToIndex = (targetIdx: number, releaseVelocity = 0, commitSelection = true) => {
        const safeIdx = clampIdx(targetIdx);
        const targetX = -safeIdx * ITEM_PITCH;

        activeAnimRef.current?.stop();
        lastDetentIdxRef.current = safeIdx;
        setFocusedIdx(safeIdx);

        if (commitSelection && visibleTallas[safeIdx]) {
            onSelectTalla(visibleTallas[safeIdx]);
        }

        if (prefersReducedMotion) {
            x.set(targetX);
            return;
        }

        const hasMomentum = Math.abs(releaseVelocity) > 220;
        activeAnimRef.current = animate(x, targetX, {
            type: 'spring',
            bounce: hasMomentum ? 0.14 : 0,
            duration: hasMomentum ? 0.38 : 0.32,
            velocity: releaseVelocity,
        });
    };

    // Sincronizar el foco cuando la talla cambia externamente (ej. desde la Calculadora CM):
    // ajuste de estado durante el render; la animación del dial va en el efecto de abajo
    const [lastSelectedIdx, setLastSelectedIdx] = useState(selectedIdx);
    if (selectedIdx !== lastSelectedIdx) {
        setLastSelectedIdx(selectedIdx);
        if (selectedIdx >= 0) setFocusedIdx(selectedIdx);
    }

    useEffect(() => {
        if (selectedIdx >= 0 && !dragRef.current.active) {
            const targetX = -selectedIdx * ITEM_PITCH;
            if (Math.abs(x.get() - targetX) > 1) {
                activeAnimRef.current?.stop();
                lastDetentIdxRef.current = selectedIdx;
                if (prefersReducedMotion) {
                    x.set(targetX);
                } else {
                    activeAnimRef.current = animate(x, targetX, APPLE_SPRING_CRITICALLY_DAMPED);
                }
            }
        }
    }, [selectedIdx, prefersReducedMotion, x]);

    // Limpiar animación al desmontar
    useEffect(() => {
        return () => {
            activeAnimRef.current?.stop();
        };
    }, []);

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;

        // Interrumpibilidad total (§3): detener resorte en su posición en pantalla actual
        activeAnimRef.current?.stop();
        const liveX = x.get();

        dragRef.current = {
            active: true,
            locked: false,
            pointerId: e.pointerId,
            startClientX: e.clientX,
            startClientY: e.clientY,
            startX: liveX,
            samples: [{ x: e.clientX, t: performance.now() }],
        };
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        const d = dragRef.current;
        if (!d.active || d.pointerId !== e.pointerId) return;

        const dx = e.clientX - d.startClientX;
        const dy = e.clientY - d.startClientY;

        if (!d.locked) {
            if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
                d.active = false;
                return;
            }
            if (Math.abs(dx) > 6 && Math.abs(dx) >= Math.abs(dy)) {
                d.locked = true;
                setIsDragging(true);
                trackRef.current?.setPointerCapture?.(e.pointerId);
            } else {
                return;
            }
        }

        const now = performance.now();
        d.samples.push({ x: e.clientX, t: now });
        if (d.samples.length > 6) d.samples.shift();

        // Seguimiento 1:1 + rubber-banding suave en los topes (§2 & §9)
        const rawX = d.startX + dx;
        let nextX = rawX;
        if (rawX > 0) {
            nextX = rubberband(rawX, 130, 0.55);
        } else if (rawX < minX) {
            nextX = minX + rubberband(rawX - minX, 130, 0.55);
        }
        x.set(nextX);

        // Detent háptico y lectura viva en el cuadro exacto al cruzar cada talla (§1 & §13)
        const liveIdx = clampIdx(Math.round(-nextX / ITEM_PITCH));
        if (liveIdx !== lastDetentIdxRef.current) {
            lastDetentIdxRef.current = liveIdx;
            setFocusedIdx(liveIdx);
            triggerHapticDetent(6);
        }
    };

    const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>, cancelled = false) => {
        const d = dragRef.current;
        if (!d.active || d.pointerId !== e.pointerId) return;

        if (d.locked && trackRef.current?.hasPointerCapture?.(e.pointerId)) {
            try {
                trackRef.current.releasePointerCapture(e.pointerId);
            } catch {
                // Ignore capture release errors
            }
        }

        const wasLocked = d.locked;
        d.active = false;
        d.locked = false;
        d.pointerId = null;
        setIsDragging(false);

        if (!wasLocked) return;

        if (cancelled) {
            snapToIndex(lastDetentIdxRef.current, 0, false);
            return;
        }

        // Calcular velocidad de liberación (px/s) desde el historial reciente (§5)
        const now = performance.now();
        const recent = d.samples.filter((s) => now - s.t <= 110);
        let vx = 0;
        if (recent.length >= 2) {
            const first = recent[0];
            const last = recent[recent.length - 1];
            const dt = (last.t - first.t) / 1000;
            if (dt > 0.004) {
                vx = (last.x - first.x) / dt;
            }
        }

        // Proyección exponencial de inercia exacta de Apple (§6)
        const currentX = x.get();
        const projectedX = currentX + projectMomentum(vx, 0.991);
        const clampedProjected = Math.max(minX, Math.min(0, projectedX));
        const targetIdx = clampIdx(Math.round(-clampedProjected / ITEM_PITCH));

        triggerHapticDetent(7);
        snapToIndex(targetIdx, vx, true);
    };

    const handleStep = (delta: number) => {
        const nextIdx = clampIdx(focusedIdx + delta);
        triggerHapticDetent(7);
        snapToIndex(nextIdx, 0, true);
    };

    const activeItem = visibleTallas[focusedIdx] || visibleTallas[0];
    const activeConv = activeItem
        ? convertShoeSizeLabel(activeItem.label, shoeUnit, gender, brandName)
        : null;
    const isLockedSelected = Boolean(tallaSeleccionada && activeItem?.id === tallaSeleccionada.id);

    return (
        <div className="relative rounded-2xl bg-black/55 backdrop-blur-xl border border-white/[0.09] shadow-[inset_0_2px_12px_rgba(0,0,0,0.7)] overflow-hidden select-none">
            {/* Bisel specular superior */}
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none z-20" />

            {/* Escenario del Dial de Precisión */}
            <div className="relative h-[86px] flex items-center">
                {/* Lente Central de Cristal Líquido */}
                <div className="pointer-events-none absolute top-2 bottom-2 left-1/2 -translate-x-1/2 w-[70px] rounded-xl bg-white/[0.11] border border-white/30 shadow-[0_6px_22px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.45)] z-10 flex flex-col justify-end items-center pb-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary shadow-[0_0_8px_rgba(229,9,20,0.85)]" />
                </div>

                {/* Flechas sutiles de paso (ideales en PC / mouse) */}
                <button
                    type="button"
                    onClick={() => handleStep(-1)}
                    disabled={focusedIdx <= 0}
                    aria-label="Talla anterior"
                    className="absolute left-1.5 top-1/2 -translate-y-1/2 z-30 w-7 h-7 rounded-full bg-black/65 hover:bg-white/15 border border-white/10 flex items-center justify-center text-white/70 hover:text-white disabled:opacity-20 disabled:pointer-events-none transition-all cursor-pointer active:scale-90"
                >
                    <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                    type="button"
                    onClick={() => handleStep(1)}
                    disabled={focusedIdx >= count - 1}
                    aria-label="Talla siguiente"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 z-30 w-7 h-7 rounded-full bg-black/65 hover:bg-white/15 border border-white/10 flex items-center justify-center text-white/70 hover:text-white disabled:opacity-20 disabled:pointer-events-none transition-all cursor-pointer active:scale-90"
                >
                    <ChevronRight className="w-4 h-4" />
                </button>

                {/* Pista deslizable con desvanecimiento óptico lateral */}
                <div
                    ref={trackRef}
                    role="slider"
                    aria-label="Selector deslizante de talla de calzado"
                    aria-valuemin={0}
                    aria-valuemax={Math.max(0, count - 1)}
                    aria-valuenow={focusedIdx}
                    aria-valuetext={
                        activeConv?.isShoeNumeric
                            ? `${activeConv.usLabel} US / ${activeConv.euLabel} EU`
                            : activeItem?.label
                    }
                    tabIndex={0}
                    onKeyDown={(e) => {
                        if (e.key === 'ArrowLeft') {
                            e.preventDefault();
                            handleStep(-1);
                        } else if (e.key === 'ArrowRight') {
                            e.preventDefault();
                            handleStep(1);
                        }
                    }}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={(e) => handlePointerEnd(e, false)}
                    onPointerCancel={(e) => handlePointerEnd(e, true)}
                    style={{
                        touchAction: isDragging ? 'none' : 'pan-y',
                        WebkitMaskImage:
                            'linear-gradient(to right, transparent 0%, black 18%, black 82%, transparent 100%)',
                        maskImage:
                            'linear-gradient(to right, transparent 0%, black 18%, black 82%, transparent 100%)',
                    }}
                    className={`relative w-full h-full overflow-hidden outline-none ${
                        isDragging ? 'cursor-grabbing' : 'cursor-grab'
                    }`}
                >
                    <motion.div
                        style={{ x, left: '50%' }}
                        className="absolute top-0 bottom-0 flex items-center will-change-transform"
                    >
                        <div
                            className="flex items-center"
                            style={{ marginLeft: `-${ITEM_PITCH / 2}px` }}
                        >
                            {visibleTallas.map((t, idx) => {
                                const conv = convertShoeSizeLabel(
                                    t.label,
                                    shoeUnit,
                                    gender,
                                    brandName
                                );
                                const dist = Math.abs(idx - focusedIdx);
                                const isCenter = dist === 0;

                                return (
                                    <button
                                        key={t.id}
                                        type="button"
                                        onClick={() => {
                                            if (isDragging) return;
                                            triggerHapticDetent(7);
                                            snapToIndex(idx, 0, true);
                                        }}
                                        style={{ width: `${ITEM_PITCH}px` }}
                                        className="relative h-[86px] shrink-0 flex flex-col items-center justify-center cursor-pointer focus:outline-none group"
                                    >
                                        {/* Número principal con profundidad óptica */}
                                        <span
                                            className={`font-black leading-none tracking-tight tabular-nums transition-all duration-150 ${
                                                isCenter
                                                    ? 'text-xl text-white scale-105'
                                                    : dist === 1
                                                    ? 'text-[15px] text-white/65 group-hover:text-white/90'
                                                    : 'text-xs text-white/35 group-hover:text-white/65'
                                            }`}
                                        >
                                            {conv.isShoeNumeric ? conv.primaryLabel : t.label}
                                        </span>

                                        {/* Sub-etiqueta secundaria */}
                                        {conv.isShoeNumeric && conv.secondaryLabel && (
                                            <span
                                                className={`font-mono leading-none mt-1 tabular-nums transition-all duration-150 ${
                                                    isCenter
                                                        ? 'text-[10px] font-bold text-white/80'
                                                        : 'text-[9px] font-medium text-white/35'
                                                }`}
                                            >
                                                {conv.secondaryLabel}
                                            </span>
                                        )}

                                        {/* Marcas de precisión estilo regla iOS */}
                                        <div className="mt-2 flex items-end justify-center gap-3 pointer-events-none">
                                            <span className="w-px h-1 bg-white/15 rounded-full" />
                                            <span
                                                className={`w-[1.5px] rounded-full transition-all duration-150 ${
                                                    isCenter
                                                        ? 'h-2.5 bg-white'
                                                        : dist === 1
                                                        ? 'h-2 bg-white/40'
                                                        : 'h-1.5 bg-white/20'
                                                }`}
                                            />
                                            <span className="w-px h-1 bg-white/15 rounded-full" />
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </motion.div>
                </div>
            </div>

            {/* Franja inferior de lectura óptica en vivo */}
            <div className="px-3.5 py-2 border-t border-white/[0.07] bg-white/[0.025] flex items-center justify-between gap-2 text-[11px]">
                {isLockedSelected ? (
                    <span className="inline-flex items-center gap-1.5 text-emerald-400 font-bold">
                        <Check className="w-3.5 h-3.5 shrink-0" />
                        <span>Talla lista</span>
                    </span>
                ) : (
                    <button
                        type="button"
                        onClick={() => {
                            triggerHapticDetent(7);
                            snapToIndex(focusedIdx, 0, true);
                        }}
                        className="text-white/55 hover:text-white font-medium transition-colors cursor-pointer"
                    >
                        Deslizá o tocá para elegir
                    </button>
                )}

                {activeConv && activeConv.isShoeNumeric ? (
                    <span className="font-mono font-bold text-white/90 tabular-nums">
                        {activeConv.usLabel} US · {activeConv.euLabel} EU
                        {activeConv.cm ? ` · ${activeConv.cm} cm` : ''}
                    </span>
                ) : (
                    <span className="font-mono font-bold text-white/90">
                        {activeItem?.label}
                    </span>
                )}
            </div>
        </div>
    );
}
