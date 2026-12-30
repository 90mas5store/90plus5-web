'use client';

import { useEffect, useRef, type RefObject } from 'react';

const FOCUSABLE =
    'a[href], iframe, button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Ventanas abiertas, la de arriba al final: Escape y Tab solo le tocan a esa. */
const openDialogs: symbol[] = [];

/**
 * Comportamiento de un panel modal: enfoca el panel al abrir, encierra el Tab,
 * cierra con Escape, bloquea el scroll del fondo y devuelve el foco al cerrar.
 */
export function useModalDialog<T extends HTMLElement>(
    isOpen: boolean,
    onClose: () => void,
    /** Dónde empezar, si no es el panel mismo (un campo de texto abre el teclado del teléfono) */
    initialFocusRef?: RefObject<HTMLElement | null>
) {
    const dialogRef = useRef<T>(null);
    const onCloseRef = useRef(onClose);

    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        if (!isOpen) return;

        const self = Symbol('dialog');
        openDialogs.push(self);
        const previouslyFocused = document.activeElement as HTMLElement | null;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        (initialFocusRef?.current ?? dialogRef.current)?.focus({ preventScroll: true });

        const handleKeyDown = (event: KeyboardEvent) => {
            if (openDialogs[openDialogs.length - 1] !== self) return;
            if (event.key === 'Escape') {
                event.preventDefault();
                onCloseRef.current();
                return;
            }
            const dialog = dialogRef.current;
            if (event.key !== 'Tab' || !dialog) return;

            const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
            if (focusable.length === 0) {
                event.preventDefault();
                return;
            }
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            const active = document.activeElement;
            const isInside = dialog.contains(active) && active !== dialog;

            if (event.shiftKey && (!isInside || active === first)) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && (!isInside || active === last)) {
                event.preventDefault();
                first.focus();
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => {
            openDialogs.splice(openDialogs.indexOf(self), 1);
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = previousOverflow;
            previouslyFocused?.focus?.({ preventScroll: true });
        };
    }, [isOpen, initialFocusRef]);

    return dialogRef;
}
