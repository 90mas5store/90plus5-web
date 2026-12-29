import { useCallback, useRef, useState, type RefObject } from 'react';
import { pixelsOf } from '@/lib/image/brushStroke';

const MAX_STEPS = 20;

/** Pasos del retoque, para deshacer y rehacer. */
export function useCutoutHistory(canvasRef: RefObject<HTMLCanvasElement>) {
    const steps = useRef<ImageData[]>([]);
    const [{ index, total }, setPlace] = useState({ index: -1, total: 0 });
    const indexRef = useRef(-1);

    const moveTo = useCallback((next: number) => {
        indexRef.current = next;
        setPlace({ index: next, total: steps.current.length });
    }, []);

    const record = useCallback(() => {
        const canvas = canvasRef.current;
        const pixels = canvas && pixelsOf(canvas)?.getImageData(0, 0, canvas.width, canvas.height);
        if (!pixels) return;
        steps.current = [...steps.current.slice(0, indexRef.current + 1), pixels].slice(-MAX_STEPS);
        moveTo(steps.current.length - 1);
    }, [canvasRef, moveTo]);

    const show = (next: number) => {
        const step = steps.current[next];
        if (!step || !canvasRef.current) return;
        pixelsOf(canvasRef.current)?.putImageData(step, 0, 0);
        moveTo(next);
    };

    return {
        record,
        clear: useCallback(() => {
            steps.current = [];
            moveTo(-1);
        }, [moveTo]),
        undo: () => show(indexRef.current - 1),
        redo: () => show(indexRef.current + 1),
        canUndo: index > 0,
        canRedo: index < total - 1,
    };
}
