'use client';

import { useCallback, useState, type KeyboardEvent, type RefObject } from 'react';

/**
 * Recorre con el teclado las opciones (`role="option"`) de una lista sin sacar el foco
 * del campo de texto, como espera un lector de pantalla en un buscador con sugerencias.
 * Lee las opciones del DOM, así respeta lo que está visible en ese momento.
 */
export function useListboxNavigation(listRef: RefObject<HTMLElement | null>, resetKey: string) {
    const [activeId, setActiveId] = useState<string | null>(null);

    const [lastResetKey, setLastResetKey] = useState(resetKey);
    if (resetKey !== lastResetKey) {
        setLastResetKey(resetKey);
        setActiveId(null);
    }

    const onKeyDown = useCallback(
        (event: KeyboardEvent) => {
            const options = Array.from(listRef.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? []);
            if (options.length === 0) return;
            const current = options.findIndex((option) => option.id === activeId);

            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                const step = event.key === 'ArrowDown' ? 1 : -1;
                const start = current === -1 && step === -1 ? 0 : current;
                const next = options[(start + step + options.length) % options.length];
                setActiveId(next.id);
                next.scrollIntoView?.({ block: 'nearest' });
            } else if (event.key === 'Enter' && current >= 0) {
                event.preventDefault();
                options[current].click();
            }
        },
        [activeId, listRef]
    );

    return { activeId, onKeyDown };
}
