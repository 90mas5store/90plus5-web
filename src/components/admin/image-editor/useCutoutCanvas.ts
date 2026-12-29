'use client';

import { useEffect, useRef, useState } from 'react';
import { LIGHT_BACKGROUND, sampleBackground, type BackgroundSample } from '@/lib/image/backgroundSample';
import { loadImageCorsSafe } from '@/lib/image/browserImage';
import { pixelsOf } from '@/lib/image/brushStroke';
import { ALREADY_CUT_SHARE, findGarment, type Rect } from '@/lib/images/photoFrame';
import { useCutoutHistory } from './useCutoutHistory';

interface CutoutSources {
    cutoutSrc: string;
    originalSrc: string;
    /** Lugar de la foto original dentro del recorte, si ya se había emparejado su tamaño. */
    originalPlacement: Rect | null;
}

const EMPTY: Rect = { x: 0, y: 0, width: 0, height: 0 };

/** El recorte que se está retocando y, del mismo tamaño, la foto original de donde sale la tela. */
export function useCutoutCanvas({ cutoutSrc, originalSrc, originalPlacement }: CutoutSources) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    /** Se dibuja encima para comparar, y de ella se restaura. */
    const originalRef = useRef<HTMLCanvasElement>(null);
    const placement = useRef<Rect>(EMPTY);
    const background = useRef<BackgroundSample>(LIGHT_BACKGROUND);
    const [size, setSize] = useState({ width: 1, height: 1 });
    const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
    /** Sin la foto con fondo, «Devolver» no tiene de dónde sacar tela. */
    const [hasOriginal, setHasOriginal] = useState(true);
    const [attempt, setAttempt] = useState(0);
    const history = useCutoutHistory(canvasRef);
    const { record, clear } = history;

    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            setState('loading');
            clear();
            const cutout = await loadImageCorsSafe(cutoutSrc);
            const original = originalSrc && originalSrc !== cutoutSrc ? await loadImageCorsSafe(originalSrc).catch(() => null) : null;
            try {
                const canvas = canvasRef.current;
                const copy = originalRef.current;
                if (cancelled || !canvas || !copy) return;
                const width = cutout.img.naturalWidth || cutout.img.width;
                const height = cutout.img.naturalHeight || cutout.img.height;
                for (const target of [canvas, copy]) {
                    target.width = width;
                    target.height = height;
                }
                setSize({ width, height });
                pixelsOf(canvas).drawImage(cutout.img, 0, 0, width, height);

                const place = (original && originalPlacement) || { x: 0, y: 0, width, height };
                placement.current = place;
                const ctx = pixelsOf(copy);
                ctx.drawImage((original ?? cutout).img, place.x, place.y, place.width, place.height);
                const pixels = ctx.getImageData(0, 0, width, height);
                background.current = sampleBackground(pixels);
                setHasOriginal(original !== null || !findGarment(pixels, ALREADY_CUT_SHARE));
                record();
                setState('ready');
            } finally {
                cutout.cleanup();
                original?.cleanup();
            }
        };
        load().catch((error) => {
            console.error('[retoque] No cargó la foto', error);
            if (!cancelled) setState('failed');
        });
        return () => {
            cancelled = true;
        };
    }, [cutoutSrc, originalSrc, originalPlacement, record, clear, attempt]);

    /** Cambia todo el recorte de una vez. Sin resultado, se queda como estaba. */
    const edit = (change: (cutout: ImageData, original: ImageData) => ImageData | ArrayLike<number> | null): boolean => {
        const canvas = canvasRef.current;
        const ctx = canvas && pixelsOf(canvas);
        const source = originalRef.current && pixelsOf(originalRef.current);
        if (!ctx || !source) return false;
        const cutout = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const result = change(cutout, source.getImageData(0, 0, canvas.width, canvas.height));
        if (!result) return false;
        if (result instanceof ImageData) ctx.putImageData(result, 0, 0);
        else {
            cutout.data.set(result);
            ctx.putImageData(cutout, 0, 0);
        }
        record();
        return true;
    };

    return { canvasRef, originalRef, placement, background, size, state, hasOriginal, history, edit, reload: () => setAttempt((current) => current + 1) };
}

export type CutoutCanvas = ReturnType<typeof useCutoutCanvas>;
