'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import useToastMessage from '@/hooks/useToastMessage';
import { loadImageCorsSafe } from '@/lib/image/browserImage';
import { pixelsOf } from '@/lib/image/brushStroke';
import { isAbortError, removeImageBackground } from '@/lib/image/removeBackground';
import { ALREADY_CUT_SHARE, findGarment } from '@/lib/images/photoFrame';
import type { CutoutCanvas } from './useCutoutCanvas';

/** Quitar el fondo con la IA, desde la foto original. */
export function useBackgroundRemoval(photo: CutoutCanvas, src: string, runOnOpen: boolean) {
    const toast = useToastMessage();
    const [removing, setRemoving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const request = useRef<AbortController | null>(null);
    const started = useRef(false);

    useEffect(() => () => request.current?.abort(), []);

    const run = async () => {
        const canvas = photo.canvasRef.current;
        if (!canvas || removing) return;
        const { x, y, width, height } = photo.placement.current;

        // Muchas fotos ya vienen sin fondo: no hace falta gastar en la IA
        const fillsCanvas = x <= 0 && y <= 0 && x + width >= canvas.width && y + height >= canvas.height;
        if (fillsCanvas && photo.edit((_, original) => (findGarment(original, ALREADY_CUT_SHARE) ? original : null))) {
            toast.info('Esta foto ya no tiene fondo');
            return;
        }

        const current = new AbortController();
        request.current = current;
        setRemoving(true);
        setError(null);
        try {
            const { blob, source } = await removeImageBackground(src, current.signal);
            const { img, cleanup } = await loadImageCorsSafe(blob);
            if (!current.signal.aborted) {
                const ctx = pixelsOf(canvas);
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(img, x, y, width, height);
                photo.history.record();
                if (source === 'redrawn') toast.info('La IA redibujó la prenda. Compará escudos y letras con la original antes de guardar.');
                else toast.success('Fondo quitado');
            }
            cleanup();
        } catch (cause) {
            if (current.signal.aborted || isAbortError(cause)) return;
            console.error('[retoque] No se quitó el fondo', cause);
            setError((cause instanceof Error && cause.message) || 'No se pudo quitar el fondo.');
        } finally {
            if (request.current === current) {
                request.current = null;
                setRemoving(false);
            }
        }
    };

    const latest = useRef(run);
    latest.current = run;
    useEffect(() => {
        if (!runOnOpen || photo.state !== 'ready' || started.current) return;
        started.current = true;
        void latest.current();
    }, [runOnOpen, photo.state]);

    const cancel = useCallback(() => {
        request.current?.abort();
        request.current = null;
        setRemoving(false);
    }, []);

    return { removing, error, run: () => void run(), cancel, dismiss: () => setError(null) };
}
