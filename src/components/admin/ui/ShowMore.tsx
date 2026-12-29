'use client';

import { useState, type ReactNode } from 'react';
import { TEXT_BUTTON } from './styles';

interface ShowMoreProps<T> {
    items: readonly T[];
    /** Cuántos se ven al principio. */
    first?: number;
    children: (shown: readonly T[]) => ReactNode;
}

/** Lista larga recortada: sin cuadros con desplazamiento propio adentro de la página. */
export default function ShowMore<T>({ items, first = 6, children }: ShowMoreProps<T>) {
    const [all, setAll] = useState(false);
    return (
        <>
            {children(all ? items : items.slice(0, first))}
            {items.length > first && (
                <button type="button" onClick={() => setAll(!all)} aria-expanded={all} className={`${TEXT_BUTTON} w-full justify-center border-t border-white/[0.06]`}>
                    {all ? 'Ver menos' : `Ver los ${items.length}`}
                </button>
            )}
        </>
    );
}
