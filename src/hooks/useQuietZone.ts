import { useEffect, type RefObject } from 'react';

/** Solo cuenta lo que llega a la franja de abajo, donde flotan los botones. */
const FLOATING_BAND = '-80% 0px 0px 0px';

/** Apaga la marca QUIET_ZONE de la sección cuando ya no llega a donde van los botones flotantes. */
export function useQuietZone(ref: RefObject<HTMLElement>) {
    useEffect(() => {
        const zone = ref.current;
        if (!zone) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                zone.dataset.quietZone = entry.isIntersecting ? 'on' : 'off';
            },
            { rootMargin: FLOATING_BAND }
        );
        observer.observe(zone);
        return () => observer.disconnect();
    }, [ref]);
}
