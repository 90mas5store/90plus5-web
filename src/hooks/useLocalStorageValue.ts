'use client';

import { useCallback } from 'react';
import { useClientValue, subscribeToWindowEvents } from './useClientValue';

const LOCAL_STORAGE_EVENT = '90plus5:local-storage';

function readKey(key: string): string | null {
    try {
        return window.localStorage.getItem(key);
    } catch {
        return null;
    }
}

const subscribe = subscribeToWindowEvents(LOCAL_STORAGE_EVENT, 'storage');

/**
 * Valor crudo (string) de localStorage, reactivo y sin setState en efectos.
 * Devuelve `null` en el servidor / si no existe. El setter escribe y avisa a
 * todos los componentes que lean la misma clave.
 */
export function useLocalStorageValue(key: string): [string | null, (value: string | null) => void] {
    const value = useClientValue<string | null>(() => readKey(key), null, subscribe);

    const setValue = useCallback(
        (next: string | null) => {
            try {
                if (next === null) window.localStorage.removeItem(key);
                else window.localStorage.setItem(key, next);
            } catch {
                // Almacenamiento bloqueado (modo privado, etc.)
            }
            window.dispatchEvent(new Event(LOCAL_STORAGE_EVENT));
        },
        [key]
    );

    return [value, setValue];
}
