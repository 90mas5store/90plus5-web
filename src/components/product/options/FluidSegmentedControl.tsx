'use client';

import { useRef, useState, useId } from 'react';
import { motion, useMotionValue, animate, useReducedMotion } from '@/lib/motion';
import { Check } from 'lucide-react';
import {
    APPLE_SPRING_CRITICALLY_DAMPED,
    APPLE_SPRING_RUBBER_RETURN,
    rubberband,
    triggerHapticDetent,
} from './size-selector/applePhysics';

export interface FluidSegmentOption<T extends string = string> {
    value: T;
    label: string;
    activePillClassName?: string;
    activeTextClassName?: string;
    isOffOption?: boolean;
}

interface FluidSegmentedControlProps<T extends string = string> {
    options: FluidSegmentOption<T>[];
    value: T;
    onChange: (value: T) => void;
    ariaLabel: string;
    size?: 'sm' | 'md';
    orientation?: 'horizontal' | 'vertical';
    defaultActivePillClassName?: string;
    defaultActiveTextClassName?: string;
}

export default function FluidSegmentedControl<T extends string = string>({
    options,
    value,
    onChange,
    ariaLabel,
    size = 'md',
    orientation = 'horizontal',
    defaultActivePillClassName = 'bg-white shadow-[0_6px_16px_rgba(255,255,255,0.2),0_1px_2px_rgba(0,0,0,0.4)]',
    defaultActiveTextClassName = 'text-black',
}: FluidSegmentedControlProps<T>) {
    const prefersReducedMotion = useReducedMotion();
    const scopeId = useId();
    const layoutId = `fluid-seg-${scopeId}`;

    const trackRef = useRef<HTMLDivElement | null>(null);
    const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const rubberX = useMotionValue(0);

    const [pressedVal, setPressedVal] = useState<T | null>(null);
    const [isScrubbing, setIsScrubbing] = useState(false);

    const gestureRef = useRef<{
        active: boolean;
        scrubbing: boolean;
        pointerId: number | null;
        startX: number;
        startY: number;
        startIdx: number;
        lastValue: T;
    }>({
        active: false,
        scrubbing: false,
        pointerId: null,
        startX: 0,
        startY: 0,
        startIdx: -1,
        lastValue: value,
    });

    const findOptionAtPoint = (clientX: number, clientY: number): number => {
        let bestIdx = -1;
        let bestDist = Infinity;

        for (let i = 0; i < options.length; i++) {
            const btn = btnRefs.current[i];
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

    const commitOption = (idx: number) => {
        const opt = options[idx];
        if (!opt) return;
        if (gestureRef.current.lastValue !== opt.value) {
            gestureRef.current.lastValue = opt.value;
            onChange(opt.value);
            triggerHapticDetent(6);
        }
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>, idx: number) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        setPressedVal(options[idx].value);
        gestureRef.current = {
            active: true,
            scrubbing: false,
            pointerId: e.pointerId,
            startX: e.clientX,
            startY: e.clientY,
            startIdx: idx,
            lastValue: value,
        };
    };

    const isVertical = orientation === 'vertical';

    const handleTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        // En modo vertical respetamos siempre el scroll táctil natural sin capturar drag
        if (isVertical) return;

        const g = gestureRef.current;
        if (!g.active || g.pointerId !== e.pointerId) return;

        const dx = e.clientX - g.startX;
        const dy = e.clientY - g.startY;

        if (!g.scrubbing) {
            if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
                g.active = false;
                setPressedVal(null);
                return;
            }
            if (Math.abs(dx) > 7 && Math.abs(dx) >= Math.abs(dy)) {
                g.scrubbing = true;
                setIsScrubbing(true);
                trackRef.current?.setPointerCapture?.(e.pointerId);
                commitOption(g.startIdx);
            } else {
                return;
            }
        }

        const hitIdx = findOptionAtPoint(e.clientX, e.clientY);
        if (hitIdx >= 0) {
            commitOption(hitIdx);
            setPressedVal(options[hitIdx].value);
        }

        const rect = trackRef.current?.getBoundingClientRect();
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

        if (g.scrubbing && trackRef.current?.hasPointerCapture?.(e.pointerId)) {
            try {
                trackRef.current.releasePointerCapture(e.pointerId);
            } catch {
                // Ignore capture release errors
            }
        }

        if (!cancelled && !g.scrubbing && g.startIdx >= 0) {
            const dx = Math.abs(e.clientX - g.startX);
            const dy = Math.abs(e.clientY - g.startY);
            if (dx < 12 && dy < 12) {
                const target = options[g.startIdx];
                if (target) {
                    if (target.value !== value) triggerHapticDetent(6);
                    onChange(target.value);
                }
            }
        }

        if (rubberX.get() !== 0) {
            animate(rubberX, 0, prefersReducedMotion ? { duration: 0.1 } : APPLE_SPRING_RUBBER_RETURN);
        }

        g.active = false;
        g.scrubbing = false;
        g.pointerId = null;
        setPressedVal(null);
        setIsScrubbing(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
        let nextIdx = -1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
            nextIdx = (idx + 1) % options.length;
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
            nextIdx = (idx - 1 + options.length) % options.length;
        } else if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onChange(options[idx].value);
            triggerHapticDetent(6);
            return;
        }
        if (nextIdx >= 0) {
            e.preventDefault();
            onChange(options[nextIdx].value);
            triggerHapticDetent(6);
            btnRefs.current[nextIdx]?.focus();
        }
    };

    const paddingClass = isVertical
        ? 'py-2.5 px-3 text-xs'
        : size === 'sm'
        ? 'py-1.5 px-2.5 text-[10.5px]'
        : 'py-2.5 px-3 text-xs';

    return (
        <motion.div
            ref={trackRef}
            role="radiogroup"
            aria-label={ariaLabel}
            style={{
                x: isVertical ? 0 : rubberX,
                touchAction: isScrubbing && !isVertical ? 'none' : 'pan-y',
            }}
            onPointerMove={handleTrackPointerMove}
            onPointerUp={(e) => finishGesture(e, false)}
            onPointerCancel={(e) => finishGesture(e, true)}
            className={`relative p-1 rounded-xl bg-black/60 backdrop-blur-xl border border-white/10 shadow-[inset_0_2px_8px_rgba(0,0,0,0.6)] select-none ${
                isVertical
                    ? `flex flex-col gap-1 ${options.length > 5 ? 'max-h-[248px] overflow-y-auto custom-scrollbar' : 'overflow-hidden'}`
                    : 'flex gap-1 overflow-hidden'
            }`}
        >
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent pointer-events-none" />

            {options.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isPressed = pressedVal === opt.value;
                const activePill = opt.activePillClassName || defaultActivePillClassName;
                const activeText = opt.activeTextClassName || defaultActiveTextClassName;

                return (
                    <button
                        key={opt.value}
                        ref={(el) => {
                            btnRefs.current[idx] = el;
                        }}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onPointerDown={(e) => handlePointerDown(e, idx)}
                        // Lectores de pantalla y control por voz solo generan un clic, sin gesto previo
                        onClick={() => !isSelected && onChange(opt.value)}
                        onKeyDown={(e) => handleKeyDown(e, idx)}
                        className={`relative ${
                            isVertical
                                ? 'w-full text-left flex items-center justify-between gap-3 font-bold tracking-normal normal-case'
                                : 'flex-1 text-center font-black uppercase tracking-wider'
                        } ${paddingClass} rounded-[9px] transition-transform duration-100 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                            isPressed && !isScrubbing ? 'scale-[0.98]' : 'scale-100'
                        } ${
                            isSelected
                                ? activeText
                                : 'text-white/65 hover:text-white hover:bg-white/[0.04]'
                        }`}
                    >
                        {isSelected && (
                            <motion.div
                                layoutId={layoutId}
                                transition={
                                    prefersReducedMotion
                                        ? { duration: 0.1 }
                                        : APPLE_SPRING_CRITICALLY_DAMPED
                                }
                                className={`absolute inset-0 rounded-[9px] pointer-events-none ${activePill}`}
                            />
                        )}
                        <span
                            className={`relative z-10 ${
                                isVertical ? 'leading-snug' : 'block truncate'
                            }`}
                        >
                            {opt.label}
                        </span>

                        {isVertical && (
                            <span
                                className={`relative z-10 w-4 h-4 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                                    isSelected
                                        ? opt.isOffOption
                                            ? 'border-white/30 bg-white/10 text-white/75'
                                            : 'border-black/20 bg-black text-white'
                                        : 'border-white/20 bg-transparent'
                                }`}
                            >
                                {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                            </span>
                        )}
                    </button>
                );
            })}
        </motion.div>
    );
}
