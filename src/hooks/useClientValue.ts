'use client';

import { useSyncExternalStore } from 'react';

const noopSubscribe = () => () => {};

/**
 * Lee un valor que solo existe en el navegador (localStorage, matchMedia, window…)
 * sin hacer setState dentro de un efecto y sin romper la hidratación.
 *
 * - En el servidor (y en la hidratación) devuelve `serverValue`.
 * - En el cliente devuelve `getSnapshot()` y se vuelve a leer cuando `subscribe` avisa.
 *
 * `getSnapshot` debe devolver valores primitivos (string/number/boolean/null)
 * para que React pueda compararlos sin re-renders infinitos.
 */
export function useClientValue<T extends string | number | boolean | null>(
    getSnapshot: () => T,
    serverValue: T,
    subscribe: (onChange: () => void) => () => void = noopSubscribe
): T {
    return useSyncExternalStore(subscribe, getSnapshot, () => serverValue);
}

/** Suscripción a uno o varios eventos de `window`. */
export function subscribeToWindowEvents(...events: string[]) {
    return (onChange: () => void) => {
        events.forEach((evt) => window.addEventListener(evt, onChange));
        return () => events.forEach((evt) => window.removeEventListener(evt, onChange));
    };
}
