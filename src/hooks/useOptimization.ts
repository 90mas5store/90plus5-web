'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useClientValue } from './useClientValue';

/**
 * Hook para debounce de valores
 * Útil para búsquedas y filtros
 */
export function useDebounce<T>(value: T, delay: number = 300): T {
    const [debouncedValue, setDebouncedValue] = useState<T>(value);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedValue(value);
        }, delay);

        return () => {
            clearTimeout(timer);
        };
    }, [value, delay]);

    return debouncedValue;
}

/**
 * Hook para debounce de callbacks
 * Útil para llamadas a API o funciones costosas
 */
export function useDebouncedCallback<T extends (...args: unknown[]) => any>(
    callback: T,
    delay: number = 300
): T {
    const callbackRef = useRef(callback);
    const timeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);

    // Mantener referencia actualizada del callback
    useEffect(() => {
        callbackRef.current = callback;
    }, [callback]);

    const debouncedCallback = useCallback(
        (...args: unknown[]) => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }

            timeoutRef.current = setTimeout(() => {
                callbackRef.current(...args);
            }, delay);
        },
        [delay]
    ) as unknown as T;

    // Cleanup al desmontar
    useEffect(() => {
        return () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
        };
    }, []);

    return debouncedCallback;
}

/**
 * Hook para detectar si el usuario prefiere reducir animaciones
 */
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function getReducedMotionSnapshot(): boolean {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function subscribeToReducedMotion(onChange: () => void) {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {};
    const mediaQuery = window.matchMedia(REDUCED_MOTION_QUERY);
    mediaQuery.addEventListener?.('change', onChange);
    return () => mediaQuery.removeEventListener?.('change', onChange);
}

export function usePrefersReducedMotion(): boolean {
    // false en SSR/hidratación; valor real en el cliente y reactivo a cambios del sistema
    return useClientValue(getReducedMotionSnapshot, false, subscribeToReducedMotion);
}

/**
 * Hook para throttle de callbacks
 * Útil para scroll events
 */
export function useThrottledCallback<T extends (...args: unknown[]) => any>(
    callback: T,
    delay: number = 100
): T {
    const lastCallRef = useRef<number>(0);
    const callbackRef = useRef(callback);

    useEffect(() => {
        callbackRef.current = callback;
    }, [callback]);

    const throttledCallback = useCallback(
        (...args: unknown[]) => {
            const now = Date.now();
            if (now - lastCallRef.current >= delay) {
                lastCallRef.current = now;
                callbackRef.current(...args);
            }
        },
        [delay]
    ) as unknown as T;

    return throttledCallback;
}

/**
 * Hook para detectar si el componente está montado
 * Útil para evitar actualizaciones de estado en componentes desmontados
 */
export function useIsMounted(): () => boolean {
    const isMountedRef = useRef(false);

    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
        };
    }, []);

    return useCallback(() => isMountedRef.current, []);
}

/**
 * Hook para intersection observer
 * Útil para lazy loading y animaciones on scroll
 */
export function useInView(
    options?: IntersectionObserverInit
): [React.RefObject<HTMLElement>, boolean] {
    const ref = useRef<HTMLElement>(null);
    const [isInView, setIsInView] = useState(false);

    useEffect(() => {
        const element = ref.current;
        if (!element) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                setIsInView(entry.isIntersecting);
            },
            {
                threshold: 0.1,
                ...options,
            }
        );

        observer.observe(element);

        return () => observer.disconnect();
    }, [options]);

    return [ref, isInView];
}
