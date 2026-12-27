'use client';

import { useRef, useState, useId } from 'react';
import { motion, useMotionValue, animate, useReducedMotion } from '@/lib/motion';
import { SelectedOption } from '@/types/productCustomizer';
import { ShoeSizeSystem, convertShoeSizeLabel } from '@/lib/utils/shoeSizes';
import {
    APPLE_SPRING_CRITICALLY_DAMPED,
    APPLE_SPRING_RUBBER_RETURN,
    rubberband,
    triggerHapticDetent,
} from './applePhysics';

interface SizeItem {
    id: string;
    label: string;
    additional_cost?: number;
}

interface FluidSizeScrubberDockProps {
    visibleTallas: SizeItem[];
    tallaSeleccionada: SelectedOption | null;
    onSelectTalla: (talla: SelectedOption) => void;
    isShoe: boolean;
    shoeUnit: ShoeSizeSystem;
    gender?: string | null;
    brandName?: string | null;
}

export default function FluidSizeScrubberDock({
    visibleTallas,
    tallaSeleccionada,
    onSelectTalla,
    isShoe,
    shoeUnit,
    gender,
    brandName,
}: FluidSizeScrubberDockProps) {
    const prefersReducedMotion = useReducedMotion();
    const layoutScopeId = useId();
    const pillLayoutId = `fluid-size-pill-${layoutScopeId}`;

    const dockRef = useRef<HTMLDivElement | null>(null);
    const cellRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const rubberX = useMotionValue(0);

    const [pressedId, setPressedId] = useState<string | null>(null);
    const [isScrubbing, setIsScrubbing] = useState(false);

    const gestureRef = useRef<{
        active: boolean;
        scrubbing: boolean;
        pointerId: number | null;
        startX: number;
        startY: number;
        startIdx: number;
        lastSelectedId: string | null;
    }>({
        active: false,
        scrubbing: false,
        pointerId: null,
        startX: 0,
        startY: 0,
        startIdx: -1,
        lastSelectedId: null,
    });

    const hasLongLabels = visibleTallas.some((t) => t.label.trim().length > 4);
    const gridColsClass = isShoe
        ? 'grid-cols-4 sm:grid-cols-5'
        : hasLongLabels
        ? 'grid-cols-2 sm:grid-cols-3'
        : visibleTallas.length <= 3
        ? 'grid-cols-3'
        : visibleTallas.length === 4 || visibleTallas.length === 7 || visibleTallas.length === 8
        ? 'grid-cols-4'
        : visibleTallas.length === 5
        ? 'grid-cols-5'
        : visibleTallas.length === 6
        ? 'grid-cols-3 sm:grid-cols-6'
        : 'grid-cols-4 sm:grid-cols-5';

    const findCellAtPoint = (clientX: number, clientY: number): number => {
        let bestIdx = -1;
        let bestDist = Infinity;

        for (let i = 0; i < visibleTallas.length; i++) {
            const btn = cellRefs.current[i];
            if (!btn) continue;
            const rect = btn.getBoundingClientRect();

            // Impacto directo dentro de la celda
            if (
                clientX >= rect.left &&
                clientX <= rect.right &&
                clientY >= rect.top &&
                clientY <= rect.bottom
            ) {
                return i;
            }

            // Celda más cercana (para seguimiento continuo sin saltos en los huecos)
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const dist = Math.hypot(clientX - cx, clientY - cy);
            if (dist < bestDist) {
                bestDist = dist;
                bestIdx = i;
            }
        }
        return bestIdx;
    };

    const commitSize = (idx: number) => {
        const item = visibleTallas[idx];
        if (!item) return;
        if (gestureRef.current.lastSelectedId !== item.id) {
            gestureRef.current.lastSelectedId = item.id;
            onSelectTalla(item);
            triggerHapticDetent(6);
        }
    };

    const handleCellPointerDown = (e: React.PointerEvent<HTMLButtonElement>, idx: number) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        const item = visibleTallas[idx];
        setPressedId(item.id);

        gestureRef.current = {
            active: true,
            scrubbing: false,
            pointerId: e.pointerId,
            startX: e.clientX,
            startY: e.clientY,
            startIdx: idx,
            lastSelectedId: tallaSeleccionada?.id ?? null,
        };
    };

    const handleDockPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        const g = gestureRef.current;
        if (!g.active || g.pointerId !== e.pointerId) return;

        const dx = e.clientX - g.startX;
        const dy = e.clientY - g.startY;

        // Histéresis Apple (~8px): respeta el scroll vertical nativo en móvil antes de enganchar el scrub
        if (!g.scrubbing) {
            if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
                g.active = false;
                setPressedId(null);
                return;
            }
            if (Math.abs(dx) > 8 && Math.abs(dx) >= Math.abs(dy)) {
                g.scrubbing = true;
                setIsScrubbing(true);
                dockRef.current?.setPointerCapture?.(e.pointerId);
                commitSize(g.startIdx);
            } else {
                return;
            }
        }

        // Seguimiento 1:1 de celda bajo el dedo/cursor
        const hitIdx = findCellAtPoint(e.clientX, e.clientY);
        if (hitIdx >= 0) {
            commitSize(hitIdx);
            setPressedId(visibleTallas[hitIdx].id);
        }

        // Efecto goma (rubber-banding) si arrastra más allá de los bordes del dock
        const dockRect = dockRef.current?.getBoundingClientRect();
        if (dockRect && !prefersReducedMotion) {
            if (e.clientX < dockRect.left) {
                const overshoot = e.clientX - dockRect.left;
                rubberX.set(rubberband(overshoot, dockRect.width * 0.35, 0.45));
            } else if (e.clientX > dockRect.right) {
                const overshoot = e.clientX - dockRect.right;
                rubberX.set(rubberband(overshoot, dockRect.width * 0.35, 0.45));
            } else if (rubberX.get() !== 0) {
                rubberX.set(0);
            }
        }
    };

    const finishGesture = (e: React.PointerEvent<HTMLDivElement>, cancelled = false) => {
        const g = gestureRef.current;
        if (!g.active || g.pointerId !== e.pointerId) return;

        if (g.scrubbing && dockRef.current?.hasPointerCapture?.(e.pointerId)) {
            try {
                dockRef.current.releasePointerCapture(e.pointerId);
            } catch {
                // Ignore capture release errors
            }
        }

        if (!cancelled && !g.scrubbing && g.startIdx >= 0) {
            const dx = Math.abs(e.clientX - g.startX);
            const dy = Math.abs(e.clientY - g.startY);
            if (dx < 12 && dy < 12) {
                const target = visibleTallas[g.startIdx];
                if (target) {
                    onSelectTalla(target);
                    triggerHapticDetent(7);
                }
            }
        }

        if (rubberX.get() !== 0) {
            animate(rubberX, 0, prefersReducedMotion ? { duration: 0.1 } : APPLE_SPRING_RUBBER_RETURN);
        }

        g.active = false;
        g.scrubbing = false;
        g.pointerId = null;
        setPressedId(null);
        setIsScrubbing(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
        let nextIdx = -1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
            nextIdx = (idx + 1) % visibleTallas.length;
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
            nextIdx = (idx - 1 + visibleTallas.length) % visibleTallas.length;
        } else if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectTalla(visibleTallas[idx]);
            triggerHapticDetent(7);
            return;
        }
        if (nextIdx >= 0) {
            e.preventDefault();
            onSelectTalla(visibleTallas[nextIdx]);
            cellRefs.current[nextIdx]?.focus();
        }
    };

    return (
        <div className="space-y-1.5">
            {/* Dock de cristal hundido (Apple Material Depth) con scrubbing 1:1 */}
            <motion.div
                ref={dockRef}
                role="radiogroup"
                aria-label="Selector de talla"
                style={{ x: rubberX, touchAction: isScrubbing ? 'none' : 'pan-y' }}
                onPointerMove={handleDockPointerMove}
                onPointerUp={(e) => finishGesture(e, false)}
                onPointerCancel={(e) => finishGesture(e, true)}
                className="relative rounded-2xl bg-black/55 backdrop-blur-xl border border-white/[0.09] p-1.5 shadow-[inset_0_2px_10px_rgba(0,0,0,0.65)] select-none overflow-hidden"
            >
                {/* Bisel specular superior */}
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent pointer-events-none" />

                <div className={`grid ${gridColsClass} gap-1.5 relative`}>
                    {visibleTallas.map((t, idx) => {
                        const isSelected = tallaSeleccionada?.id === t.id;
                        const isPressed = pressedId === t.id;
                        const shoeConv = isShoe
                            ? convertShoeSizeLabel(t.label, shoeUnit, gender, brandName)
                            : null;

                        return (
                            <button
                                key={t.id}
                                ref={(el) => {
                                    cellRefs.current[idx] = el;
                                }}
                                type="button"
                                role="radio"
                                aria-checked={isSelected}
                                onPointerDown={(e) => handleCellPointerDown(e, idx)}
                                // Lectores de pantalla y control por voz solo generan un clic, sin gesto previo
                                onClick={() => !isSelected && onSelectTalla(t)}
                                onKeyDown={(e) => handleKeyDown(e, idx)}
                                className={`relative w-full ${
                                    isShoe ? 'h-12' : 'h-11'
                                } px-1.5 rounded-[11px] flex flex-col items-center justify-center transition-transform duration-100 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                                    isPressed && !isScrubbing ? 'scale-[0.94]' : 'scale-100'
                                } ${
                                    isSelected
                                        ? 'text-black'
                                        : 'text-white/75 hover:text-white hover:bg-white/[0.06]'
                                }`}
                            >
                                {/* Cápsula Física Elevada con resorte compartido (layoutId) */}
                                {isSelected && (
                                    <motion.div
                                        layoutId={pillLayoutId}
                                        transition={
                                            prefersReducedMotion
                                                ? { duration: 0.12 }
                                                : APPLE_SPRING_CRITICALLY_DAMPED
                                        }
                                        className="absolute inset-0 rounded-[11px] bg-white shadow-[0_6px_18px_rgba(255,255,255,0.22),0_1px_2px_rgba(0,0,0,0.45)] pointer-events-none"
                                    >
                                        <div className="absolute inset-x-2 top-0 h-px bg-white pointer-events-none" />
                                    </motion.div>
                                )}

                                <span className="relative z-10 text-sm font-black leading-none tracking-tight tabular-nums">
                                    {shoeConv && shoeConv.isShoeNumeric
                                        ? shoeConv.primaryLabel
                                        : t.label}
                                </span>

                                {shoeConv && shoeConv.isShoeNumeric && shoeConv.secondaryLabel ? (
                                    <span
                                        className={`relative z-10 text-[9px] font-mono leading-none mt-1 font-bold tabular-nums ${
                                            isSelected ? 'text-black/60' : 'text-white/40'
                                        }`}
                                    >
                                        {shoeConv.secondaryLabel}
                                    </span>
                                ) : null}

                                {t.additional_cost && t.additional_cost > 0 ? (
                                    <span
                                        className={`relative z-10 text-[8.5px] font-mono leading-none mt-1 font-extrabold tabular-nums ${
                                            isSelected ? 'text-red-600' : 'text-amber-400/90'
                                        }`}
                                    >
                                        +L{t.additional_cost}
                                    </span>
                                ) : null}
                            </button>
                        );
                    })}
                </div>
            </motion.div>

            {/* Pista táctil sutil antes de elegir */}
            {!tallaSeleccionada && !isShoe && (
                <p className="text-[10.5px] text-white/40 font-medium px-1">
                    Tocá tu talla para elegirla
                </p>
            )}
        </div>
    );
}
