'use client';

import { useRef, useState, useId } from 'react';
import { motion, useMotionValue, animate, useReducedMotion } from '@/lib/motion';
import { Sparkles, Gem, Shield } from 'lucide-react';
import { SelectedOption } from '@/types/productCustomizer';
import { formatVersionLabel } from '@/lib/products/versionLabel';
import {
    APPLE_SPRING_CRITICALLY_DAMPED,
    APPLE_SPRING_RUBBER_RETURN,
    rubberband,
    triggerHapticDetent,
} from './size-selector/applePhysics';

interface ProductVersionSelectorProps {
    versiones: { id: string; label: string }[];
    stepNumber: number | null;
    versionSeleccionada: SelectedOption | null;
    preciosPorVersion: Record<string, number>;
    originalesPorVersion: Record<string, { price: number; active: boolean }>;
    fallbackPrice?: number;
    isShoe: boolean;
    onSelectVersion: (
        version: SelectedOption,
        price: number,
        original: { price: number; active: boolean } | null
    ) => void;
}

function getVersionMeta(label: string) {
    const lower = label.toLowerCase();
    if (lower.includes('player') || lower.includes('jugador')) {
        return {
            Icon: Gem,
            activeIconClass: 'text-amber-600',
            inactiveIconClass: 'text-amber-400/75',
            tag: 'Corte atlético al cuerpo',
        };
    }
    if (lower.includes('fan') || lower.includes('aficionado')) {
        return {
            Icon: Shield,
            activeIconClass: 'text-blue-600',
            inactiveIconClass: 'text-blue-400/75',
            tag: 'Corte cómodo bordado',
        };
    }
    return {
        Icon: Sparkles,
        activeIconClass: 'text-primary',
        inactiveIconClass: 'text-primary/75',
        tag: 'Versión disponible',
    };
}

export default function ProductVersionSelector({
    versiones,
    stepNumber,
    versionSeleccionada,
    preciosPorVersion,
    originalesPorVersion,
    fallbackPrice = 0,
    isShoe,
    onSelectVersion,
}: ProductVersionSelectorProps) {
    const prefersReducedMotion = useReducedMotion();
    const scopeId = useId();
    const pillLayoutId = `fluid-version-surface-${scopeId}`;

    const dockRef = useRef<HTMLDivElement | null>(null);
    const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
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

    if (!versiones || versiones.length === 0) return null;

    const selectAt = (idx: number) => {
        const v = versiones[idx];
        if (!v) return;
        if (gestureRef.current.lastSelectedId !== v.id) {
            gestureRef.current.lastSelectedId = v.id;
            onSelectVersion(
                v,
                preciosPorVersion?.[v.label] ?? fallbackPrice,
                originalesPorVersion?.[v.label] ?? null
            );
            triggerHapticDetent(7);
        }
    };

    const findCardAtPoint = (clientX: number, clientY: number): number => {
        let bestIdx = -1;
        let bestDist = Infinity;

        for (let i = 0; i < versiones.length; i++) {
            const btn = cardRefs.current[i];
            if (!btn) continue;
            const rect = btn.getBoundingClientRect();
            if (
                clientX >= rect.left &&
                clientX <= rect.right &&
                clientY >= rect.top &&
                clientY <= rect.bottom
            ) {
                return i;
            }
            const dist = Math.hypot(
                clientX - (rect.left + rect.width / 2),
                clientY - (rect.top + rect.height / 2)
            );
            if (dist < bestDist) {
                bestDist = dist;
                bestIdx = i;
            }
        }
        return bestIdx;
    };

    const handleCardPointerDown = (e: React.PointerEvent<HTMLButtonElement>, idx: number) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        setPressedId(versiones[idx].id);
        gestureRef.current = {
            active: true,
            scrubbing: false,
            pointerId: e.pointerId,
            startX: e.clientX,
            startY: e.clientY,
            startIdx: idx,
            lastSelectedId: versionSeleccionada?.id ?? null,
        };
    };

    const handleDockPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        const g = gestureRef.current;
        if (!g.active || g.pointerId !== e.pointerId) return;

        const dx = e.clientX - g.startX;
        const dy = e.clientY - g.startY;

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
                selectAt(g.startIdx);
            } else {
                return;
            }
        }

        const hitIdx = findCardAtPoint(e.clientX, e.clientY);
        if (hitIdx >= 0) {
            selectAt(hitIdx);
            setPressedId(versiones[hitIdx].id);
        }

        const rect = dockRef.current?.getBoundingClientRect();
        if (rect && !prefersReducedMotion) {
            if (e.clientX < rect.left) {
                rubberX.set(rubberband(e.clientX - rect.left, rect.width * 0.35, 0.45));
            } else if (e.clientX > rect.right) {
                rubberX.set(rubberband(e.clientX - rect.right, rect.width * 0.35, 0.45));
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
                const v = versiones[g.startIdx];
                if (v) {
                    if (v.id !== versionSeleccionada?.id) triggerHapticDetent(7);
                    onSelectVersion(
                        v,
                        preciosPorVersion?.[v.label] ?? fallbackPrice,
                        originalesPorVersion?.[v.label] ?? null
                    );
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

    // Lectores de pantalla y control por voz solo generan un clic, sin gesto previo
    const handleCardClick = (idx: number) => {
        const v = versiones[idx];
        if (!v || v.id === versionSeleccionada?.id) return;
        onSelectVersion(
            v,
            preciosPorVersion?.[v.label] ?? fallbackPrice,
            originalesPorVersion?.[v.label] ?? null
        );
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
        let nextIdx = -1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
            nextIdx = (idx + 1) % versiones.length;
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
            nextIdx = (idx - 1 + versiones.length) % versiones.length;
        } else if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            const v = versiones[idx];
            onSelectVersion(
                v,
                preciosPorVersion?.[v.label] ?? fallbackPrice,
                originalesPorVersion?.[v.label] ?? null
            );
            triggerHapticDetent(7);
            return;
        }
        if (nextIdx >= 0) {
            e.preventDefault();
            const v = versiones[nextIdx];
            onSelectVersion(
                v,
                preciosPorVersion?.[v.label] ?? fallbackPrice,
                originalesPorVersion?.[v.label] ?? null
            );
            triggerHapticDetent(7);
            cardRefs.current[nextIdx]?.focus();
        }
    };

    return (
        <div className="space-y-2">
            <div className="flex justify-between items-center">
                <span className="text-xs font-bold uppercase tracking-wider text-white/60">
                    {stepNumber ? `${stepNumber}. Elegí tu versión` : 'Elegí tu versión'}
                </span>
            </div>

            {/* Riel único limpio: 1 superficie blanca deslizante, cero píldoras anidadas */}
            <motion.div
                ref={dockRef}
                role="radiogroup"
                aria-label="Versión del producto"
                style={{ x: rubberX, touchAction: isScrubbing ? 'none' : 'pan-y' }}
                onPointerMove={handleDockPointerMove}
                onPointerUp={(e) => finishGesture(e, false)}
                onPointerCancel={(e) => finishGesture(e, true)}
                className="relative rounded-2xl bg-black/55 backdrop-blur-xl border border-white/[0.09] p-1.5 shadow-[inset_0_2px_10px_rgba(0,0,0,0.65)] select-none overflow-hidden"
            >
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent pointer-events-none" />

                <div className="grid grid-cols-2 gap-1.5 relative">
                    {versiones.map((v, idx) => {
                        const { Icon, activeIconClass, inactiveIconClass, tag } = getVersionMeta(
                            v.label
                        );
                        const isSelected = versionSeleccionada?.id === v.id;
                        const isPressed = pressedId === v.id;
                        const versionPrice = preciosPorVersion?.[v.label] ?? fallbackPrice;

                        return (
                            <button
                                key={v.id}
                                ref={(el) => {
                                    cardRefs.current[idx] = el;
                                }}
                                type="button"
                                role="radio"
                                aria-checked={isSelected}
                                onPointerDown={(e) => handleCardPointerDown(e, idx)}
                                onClick={() => handleCardClick(idx)}
                                onKeyDown={(e) => handleKeyDown(e, idx)}
                                className={`relative px-3.5 py-3 rounded-[11px] text-left group cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-white/60 flex flex-col justify-between transition-transform duration-100 ${
                                    isPressed && !isScrubbing ? 'scale-[0.97]' : 'scale-100'
                                } ${
                                    isSelected
                                        ? 'text-black'
                                        : 'text-white/75 hover:bg-white/[0.05] hover:text-white'
                                }`}
                            >
                                {/* Única superficie elevada deslizante (mismo lenguaje que Tallas) */}
                                {isSelected && (
                                    <motion.div
                                        layoutId={pillLayoutId}
                                        transition={
                                            prefersReducedMotion
                                                ? { duration: 0.12 }
                                                : APPLE_SPRING_CRITICALLY_DAMPED
                                        }
                                        className="absolute inset-0 rounded-[11px] bg-white shadow-[0_6px_20px_rgba(255,255,255,0.2),0_1px_2px_rgba(0,0,0,0.4)] pointer-events-none"
                                    />
                                )}

                                {/* Fila tipográfica limpia: Nombre + Precio directo (sin píldora) */}
                                <div className="relative z-10 flex items-baseline justify-between gap-2">
                                    <span
                                        className={`font-black text-sm sm:text-[15px] tracking-tight leading-none ${
                                            isSelected ? 'text-black' : 'text-white/85'
                                        }`}
                                    >
                                        {formatVersionLabel(v.label)}
                                    </span>
                                    <span
                                        className={`font-mono text-xs sm:text-[13px] font-bold tabular-nums leading-none shrink-0 ${
                                            isSelected ? 'text-black/75' : 'text-white/55'
                                        }`}
                                    >
                                        L{' '}
                                        {versionPrice.toLocaleString('es-HN', {
                                            minimumFractionDigits: 0,
                                            maximumFractionDigits: 0,
                                        })}
                                    </span>
                                </div>

                                {!isShoe && (
                                    <div className="relative z-10 flex items-center gap-1.5 mt-1.5 text-[10.5px] leading-tight">
                                        <Icon
                                            className={`w-3 h-3 shrink-0 ${
                                                isSelected ? activeIconClass : inactiveIconClass
                                            }`}
                                        />
                                        <span
                                            className={`truncate ${
                                                isSelected
                                                    ? 'text-black/65 font-semibold'
                                                    : 'text-white/45 font-medium'
                                            }`}
                                        >
                                            {tag}
                                        </span>
                                    </div>
                                )}
                            </button>
                        );
                    })}
                </div>
            </motion.div>
        </div>
    );
}
