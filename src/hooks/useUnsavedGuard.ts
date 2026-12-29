'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { setLeaveGuard } from '@/lib/navigation/leaveGuard';

/** Si «atrás» no lleva a ningún lado (la página se abrió sola), se va a `fallback`. */
const BACK_TIMEOUT = 500;

/**
 * Evita perder cambios: pregunta antes de seguir un enlace, volver atrás o cerrar la pestaña.
 * Devuelve lo que hay que mostrar mientras se espera la respuesta.
 */
export function useUnsavedGuard(dirty: boolean, fallback: string) {
    const router = useRouter();
    const [pending, setPending] = useState<{ go: () => void } | null>(null);
    const dirtyRef = useRef(dirty);
    const leavingRef = useRef(false);
    /** Hay una entrada repetida en el historial para poder detener el botón «atrás». */
    const armedRef = useRef(false);
    const backTimerRef = useRef<number | undefined>(undefined);

    useEffect(() => {
        dirtyRef.current = dirty;
        if (dirty && !armedRef.current) {
            window.history.pushState(window.history.state, '', window.location.href);
            armedRef.current = true;
        }
    }, [dirty]);

    useEffect(() => {
        const blocked = () => dirtyRef.current && !leavingRef.current;

        const onBeforeUnload = (event: BeforeUnloadEvent) => {
            if (!blocked()) return;
            event.preventDefault();
            event.returnValue = '';
        };

        const onClick = (event: MouseEvent) => {
            if (!blocked() || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
            const link = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
            if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
            const url = new URL(link.href, window.location.href);
            if (url.origin !== window.location.origin || url.href === window.location.href) return;
            event.preventDefault();
            event.stopPropagation();
            setPending({ go: () => router.push(url.pathname + url.search + url.hash) });
        };

        const goBack = (steps: number) => {
            window.history.go(-steps);
            backTimerRef.current = window.setTimeout(() => router.push(fallback), BACK_TIMEOUT);
        };

        const onPopState = () => {
            if (leavingRef.current) window.clearTimeout(backTimerRef.current);
            if (!armedRef.current || leavingRef.current) return;
            armedRef.current = false;
            if (!dirtyRef.current) {
                // Ya no hay nada por guardar: la entrada repetida no debe costar un toque extra
                window.history.back();
                return;
            }
            window.history.pushState(window.history.state, '', window.location.href);
            armedRef.current = true;
            setPending({ go: () => goBack(2) });
        };

        window.addEventListener('beforeunload', onBeforeUnload);
        document.addEventListener('click', onClick, true);
        window.addEventListener('popstate', onPopState);
        setLeaveGuard((go) => (blocked() ? setPending({ go }) : go()));
        return () => {
            leavingRef.current = false;
            window.clearTimeout(backTimerRef.current);
            window.removeEventListener('beforeunload', onBeforeUnload);
            document.removeEventListener('click', onClick, true);
            window.removeEventListener('popstate', onPopState);
            setLeaveGuard(null);
        };
    }, [router, fallback]);

    /** Sale sin preguntar: para cuando ya se guardó o se eligió perder los cambios. */
    const leave = useCallback((go: () => void) => {
        leavingRef.current = true;
        go();
    }, []);

    return {
        asking: pending !== null,
        stay: useCallback(() => setPending(null), []),
        discardAndLeave: () => {
            if (pending) leave(pending.go);
        },
        leave,
    };
}
