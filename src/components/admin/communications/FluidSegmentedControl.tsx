'use client';

import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export interface SegmentedOption<T extends string> {
    value: T;
    label: string;
    icon?: ReactNode;
}

interface FluidSegmentedControlProps<T extends string> {
    layoutId: string;
    options: SegmentedOption<T>[];
    value: T;
    onChange: (next: T) => void;
    fullWidth?: boolean;
    ariaLabel?: string;
}

/**
 * Control segmentado homologado con física de resorte Apple Design:
 * - Resorte críticamente amortiguado (bounce: 0, duration: 0.32s)
 * - Feedback inmediato al presionar (active:scale-[0.97])
 * - Respeta prefers-reduced-motion automáticamente
 */
export default function FluidSegmentedControl<T extends string>({
    layoutId,
    options,
    value,
    onChange,
    fullWidth = false,
    ariaLabel,
}: FluidSegmentedControlProps<T>) {
    const prefersReducedMotion = useReducedMotion();

    const springTransition = prefersReducedMotion
        ? { duration: 0.14 }
        : { type: 'spring' as const, bounce: 0, duration: 0.32 };

    return (
        <div
            role="tablist"
            aria-label={ariaLabel}
            className={`${
                fullWidth ? 'grid w-full' : 'inline-flex max-w-full overflow-x-auto'
            } items-center gap-1 bg-white/[0.04] p-1 rounded-xl sm:rounded-2xl border border-white/[0.06]`}
            style={
                fullWidth
                    ? { gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }
                    : undefined
            }
        >
            {options.map((opt) => {
                const active = opt.value === value;
                return (
                    <button
                        key={opt.value}
                        role="tab"
                        aria-selected={active}
                        type="button"
                        onClick={() => onChange(opt.value)}
                        className={`relative inline-flex items-center justify-center gap-1.5 text-xs px-3 py-1.5 rounded-lg sm:rounded-xl transition-colors duration-150 active:scale-[0.97] cursor-pointer shrink-0 select-none ${
                            active
                                ? 'text-black font-extrabold'
                                : 'text-neutral-300 hover:text-white font-semibold'
                        }`}
                    >
                        {active && (
                            <motion.span
                                layoutId={layoutId}
                                transition={springTransition}
                                className="absolute inset-0 rounded-lg sm:rounded-xl bg-white shadow-xs"
                                aria-hidden="true"
                            />
                        )}
                        <span className="relative z-10 inline-flex items-center gap-1.5 truncate">
                            {opt.icon}
                            <span className="truncate">{opt.label}</span>
                        </span>
                    </button>
                );
            })}
        </div>
    );
}
