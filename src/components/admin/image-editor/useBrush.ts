'use client';

import { useRef, useState, type PointerEvent } from 'react';
import { paintStroke, type Brush } from '@/lib/image/brushStroke';
import type { Point } from '@/lib/image/smartRestore';
import type { CutoutCanvas } from './useCutoutCanvas';

/** Con «Mover», el dedo recorre la foto ampliada en vez de pintar. */
export type Tool = Brush | 'move';

/** Pintar con mouse, dedo o lápiz. `size` va en pixeles de la pantalla. */
export function useBrush(photo: CutoutCanvas, tool: Tool, size: number, enabled: boolean) {
    const stroke = useRef<{ pointer: number; last: Point } | null>(null);
    const [cursor, setCursor] = useState<Point | null>(null);
    const canPaint = enabled && tool !== 'move';

    const paint = (event: PointerEvent<HTMLCanvasElement>, from: Point | null): Point | null => {
        const canvas = event.currentTarget;
        const box = canvas.getBoundingClientRect();
        const scale = box.width > 0 ? canvas.width / box.width : 1;
        const to = { x: (event.clientX - box.left) * scale, y: (event.clientY - box.top) * scale };
        if (tool !== 'move' && photo.originalRef.current) {
            paintStroke(canvas, photo.originalRef.current, { brush: tool, from: from ?? to, to, radius: (size * scale) / 2, background: photo.background.current });
        }
        return to;
    };
    const finish = () => {
        if (!stroke.current) return;
        stroke.current = null;
        photo.history.record();
    };
    const follow = ({ pointerType, clientX, clientY }: PointerEvent) => setCursor(canPaint && pointerType !== 'touch' ? { x: clientX, y: clientY } : null);

    return {
        cursor: canPaint ? cursor : null,
        handlers: {
            onPointerDown: (event: PointerEvent<HTMLCanvasElement>) => {
                if (!canPaint || stroke.current || (event.pointerType === 'mouse' && event.button !== 0)) return;
                event.preventDefault();
                event.currentTarget.setPointerCapture?.(event.pointerId);
                follow(event);
                stroke.current = { pointer: event.pointerId, last: paint(event, null) };
            },
            onPointerMove: (event: PointerEvent<HTMLCanvasElement>) => {
                follow(event);
                if (stroke.current?.pointer !== event.pointerId) return;
                event.preventDefault();
                stroke.current.last = paint(event, stroke.current.last);
            },
            onPointerUp: finish,
            onPointerCancel: finish,
            onPointerLeave: () => setCursor(null),
        },
    };
}
