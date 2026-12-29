import { useEffect, useState } from 'react';
import imageLoader from '@/lib/images/imageLoader';
import { readBackdrop } from '@/lib/images/edgeColor';

/** La miniatura basta para saber el color del fondo. */
const SAMPLE_WIDTH = 64;

/** Color liso del fondo de cada foto, o `undefined` mientras no se sabe o si no lo tiene. */
export function useBackdropColor(src: string, enabled: boolean): string | undefined {
    const [found, setFound] = useState<{ src: string; color: string | null } | null>(null);

    useEffect(() => {
        if (!enabled || !src) return;
        let cancelled = false;
        const sample = new Image();
        sample.crossOrigin = 'anonymous';
        sample.onload = () => {
            if (!cancelled) setFound({ src, color: readBackdrop(sample) });
        };
        sample.src = imageLoader({ src, width: SAMPLE_WIDTH });
        return () => {
            cancelled = true;
        };
    }, [src, enabled]);

    return found?.src === src ? found.color ?? undefined : undefined;
}
