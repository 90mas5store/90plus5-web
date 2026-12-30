'use client';

import { useEffect, useRef } from 'react';
import { openOverlay } from '@/lib/navigation/internalHistory';

/** En una ventana a pantalla completa, el botón Atrás del teléfono la cierra y deja la página como estaba. */
export function useBackToClose(isOpen: boolean, onClose: () => void) {
    const onCloseRef = useRef(onClose);

    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        if (isOpen) return openOverlay(() => onCloseRef.current());
    }, [isOpen]);
}
