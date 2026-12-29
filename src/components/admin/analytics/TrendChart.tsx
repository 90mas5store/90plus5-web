'use client';

import { useState, type KeyboardEvent, type PointerEvent } from 'react';

export interface TrendPoint {
    key: string;
    /** Texto corto del eje. */
    label: string;
    /** Todo lo que pasó en ese momento, en una línea. */
    detail: string;
    value: number;
    /** Parte del valor que se resalta, por ejemplo visitantes dentro de las vistas. */
    inner?: number;
    /** Lleva un punto encima, por ejemplo si hubo pedidos. */
    marked?: boolean;
}

interface TrendChartProps {
    label: string;
    points: TrendPoint[];
}

const AXIS_LABELS = 6;
const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 };

/** Barras en el tiempo. El detalle se lee arriba al tocar o deslizar el dedo, sin globos que tapen. */
export default function TrendChart({ label, points }: TrendChartProps) {
    const last = points.length - 1;
    const max = Math.max(...points.map(({ value }) => value), 1);
    const [picked, setPicked] = useState<number | null>(null);
    const highest = points.reduce((best, point, index) => (point.value > points[best].value ? index : best), 0);
    const selected = Math.min(picked ?? highest, last);
    const step = Math.ceil(points.length / AXIS_LABELS);

    const pick = ({ clientX, currentTarget }: PointerEvent<HTMLDivElement>) => {
        const { left, width } = currentTarget.getBoundingClientRect();
        setPicked(Math.max(0, Math.min(last, Math.floor(((clientX - left) / width) * points.length))));
    };
    const onKeyDown = (event: KeyboardEvent) => {
        const move = STEPS[event.key];
        if (!move) return;
        event.preventDefault();
        setPicked(Math.max(0, Math.min(last, selected + move)));
    };

    return (
        <div>
            <p className="min-h-10 text-sm text-neutral-300">
                <span className="font-bold text-white">{points[selected].label}</span> · {points[selected].detail}
            </p>
            <div
                role="slider"
                tabIndex={0}
                aria-label={label}
                aria-valuemin={1}
                aria-valuemax={points.length}
                aria-valuenow={selected + 1}
                aria-valuetext={`${points[selected].label}: ${points[selected].detail}`}
                onPointerDown={pick}
                onPointerMove={pick}
                onKeyDown={onKeyDown}
                className="flex h-36 cursor-pointer touch-pan-y items-stretch gap-0.5 rounded-lg border-b border-white/[0.06] outline-none focus-visible:ring-2 focus-visible:ring-white/40 sm:h-44 sm:gap-1"
            >
                {points.map(({ key, value, inner, marked }, index) => (
                    <div key={key} aria-hidden className={`flex min-w-0 flex-1 flex-col items-center justify-end gap-1 ${index === selected ? '' : 'opacity-60'}`}>
                        {marked && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-white" />}
                        <div
                            className={`relative w-full max-w-10 overflow-hidden rounded-t ${inner === undefined ? 'bg-primary' : 'bg-white/25'}`}
                            style={{ height: value > 0 ? `${Math.max((value / max) * 90, 3)}%` : '2px' }}
                        >
                            {inner !== undefined && value > 0 && <div className="absolute inset-x-0 bottom-0 bg-primary" style={{ height: `${Math.min((inner / value) * 100, 100)}%` }} />}
                        </div>
                    </div>
                ))}
            </div>
            {/* Misma rejilla que las barras, para que cada fecha quede bajo la suya */}
            <div aria-hidden className="mt-2 flex h-4 gap-0.5 text-[11px] text-neutral-400 sm:gap-1">
                {points.map(({ key, label: text }, index) => (
                    <span key={key} className="flex min-w-0 flex-1 justify-center whitespace-nowrap">
                        {(last - index) % step === 0 && text}
                    </span>
                ))}
            </div>
        </div>
    );
}
