import { useCallback, useEffect, useState, type RefObject } from 'react';

/** Extremos de una fila que se desplaza de lado, y cómo moverla con botones. */
export function useRowScroll(ref: RefObject<HTMLElement>, itemCount: number) {
    const [edges, setEdges] = useState({ start: true, end: true });

    const readEdges = useCallback(() => {
        const row = ref.current;
        if (!row) return;
        const start = row.scrollLeft <= 4;
        const end = row.scrollLeft + row.clientWidth >= row.scrollWidth - 4;
        setEdges((current) => (current.start === start && current.end === end ? current : { start, end }));
    }, [ref]);

    useEffect(() => {
        const row = ref.current;
        if (!row) return;
        readEdges();
        row.addEventListener('scroll', readEdges, { passive: true });
        window.addEventListener('resize', readEdges);
        return () => {
            row.removeEventListener('scroll', readEdges);
            window.removeEventListener('resize', readEdges);
        };
    }, [ref, readEdges, itemCount]);

    const move = (direction: 1 | -1) => {
        const row = ref.current;
        const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
        row?.scrollBy({ left: direction * row.clientWidth * 0.8, behavior });
    };

    return { edges, move };
}
