'use client';

import type { RefObject } from 'react';
import { useBrowserLayoutEffect } from './useBrowserLayoutEffect';

/** Menos que esto es la barra del navegador, no el teclado. */
const KEYBOARD_MIN_PX = 120;

/**
 * Ajusta una ventana fija a la parte de la pantalla que el teclado deja libre.
 * El teclado del teléfono tapa la página sin achicarla (ni `dvh` se entera): solo lo informa `visualViewport`.
 * Con el teclado abierto pone `data-keyboard`, para quitar el margen de la barra de gestos.
 */
export function useFitAboveKeyboard(ref: RefObject<HTMLElement | null>, isOpen: boolean) {
    useBrowserLayoutEffect(() => {
        const viewport = window.visualViewport;
        const element = ref.current;
        if (!isOpen || !viewport || !element) return;

        const fit = () => {
            element.style.top = `${viewport.offsetTop}px`;
            element.style.height = `${viewport.height}px`;
            element.toggleAttribute('data-keyboard', window.innerHeight - viewport.height > KEYBOARD_MIN_PX);
        };
        fit();
        viewport.addEventListener('resize', fit);
        viewport.addEventListener('scroll', fit);
        return () => {
            viewport.removeEventListener('resize', fit);
            viewport.removeEventListener('scroll', fit);
        };
    }, [ref, isOpen]);
}
