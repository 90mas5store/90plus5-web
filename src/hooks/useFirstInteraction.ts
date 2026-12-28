'use client';

import { useEffect, useState } from 'react';

const INTERACTIONS = ['pointerdown', 'keydown', 'scroll'] as const;

/** Verdadero desde que el cliente toca, teclea o baja por la página. */
export function useFirstInteraction(): boolean {
    const [hasInteracted, setHasInteracted] = useState(false);

    useEffect(() => {
        if (hasInteracted) return;
        const handle = () => setHasInteracted(true);
        INTERACTIONS.forEach((type) => window.addEventListener(type, handle, { passive: true, once: true }));
        return () => INTERACTIONS.forEach((type) => window.removeEventListener(type, handle));
    }, [hasInteracted]);

    return hasInteracted;
}
