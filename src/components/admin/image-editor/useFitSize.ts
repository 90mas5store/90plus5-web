import { useEffect, useState, type RefObject } from 'react';

const MARGIN = 32;

/** El tamaño más grande con que la foto cabe entera en el espacio que hay. */
export function useFitSize(areaRef: RefObject<HTMLElement>, { width, height }: { width: number; height: number }) {
    const [fit, setFit] = useState({ width: 0, height: 0 });
    useEffect(() => {
        const area = areaRef.current;
        if (!area) return;
        const measure = () => {
            const scale = Math.min((area.clientWidth - MARGIN) / width, (area.clientHeight - MARGIN) / height);
            setFit({ width: Math.max(1, width * scale), height: Math.max(1, height * scale) });
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(area);
        return () => observer.disconnect();
    }, [areaRef, width, height]);
    return fit;
}
