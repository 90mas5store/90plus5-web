'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ADMIN_SCROLL_ID } from '@/lib/config/adminLayout';
import { DEFAULT_VIEW, readSavedCatalog, saveCatalog, type CatalogView } from '@/lib/products/editor/catalogView';

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const SAVE_DELAY = 200;

/** Filtros, vista y posición de la lista de productos, que se conservan al ir y volver de un producto. */
export function useCatalogView(listReady: boolean) {
    const [view, setView] = useState<CatalogView>(DEFAULT_VIEW);
    const [restored, setRestored] = useState(false);
    const scrollRef = useRef(0);
    const scrolledRef = useRef(false);

    useBrowserLayoutEffect(() => {
        const saved = readSavedCatalog();
        setView(saved.view);
        scrollRef.current = saved.scroll;
        setRestored(true);
    }, []);

    useEffect(() => {
        if (restored) saveCatalog({ view, scroll: scrollRef.current });
    }, [restored, view]);

    useBrowserLayoutEffect(() => {
        const scroller = document.getElementById(ADMIN_SCROLL_ID);
        if (!scroller || !listReady || !restored) return;
        if (!scrolledRef.current) {
            scrolledRef.current = true;
            scroller.scrollTop = scrollRef.current;
        }
        const save = () => saveCatalog({ view, scroll: scrollRef.current });
        let timer: number | undefined;
        const remember = () => {
            scrollRef.current = scroller.scrollTop;
            window.clearTimeout(timer);
            timer = window.setTimeout(save, SAVE_DELAY);
        };
        scroller.addEventListener('scroll', remember, { passive: true });
        return () => {
            scroller.removeEventListener('scroll', remember);
            window.clearTimeout(timer);
            save();
        };
    }, [listReady, restored, view]);

    const updateView = useCallback((patch: Partial<CatalogView>) => setView((prev) => ({ ...prev, ...patch })), []);
    return { view, updateView };
}
