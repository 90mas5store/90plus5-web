'use client';

import { useCallback, useState } from 'react';
import { readList, saveList, type SavedList } from '@/lib/catalog/savedList';
import { currentHref, finishReturn, isReturning } from '@/lib/navigation/internalHistory';
import { useBrowserLayoutEffect } from './useBrowserLayoutEffect';

/**
 * Recuerda el listado al salir por un enlace y lo devuelve, en el mismo lugar, al volver con Atrás.
 * Quien entra por un enlace (menú, portada) empieza siempre desde el principio.
 */
export function useReturnToList() {
    const [returnedList, setReturnedList] = useState(() =>
        typeof window !== 'undefined' && isReturning() ? readList(currentHref()) : null
    );

    /** Volver de una búsqueda al catálogo no cambia de página: el listado se pide aquí en vez de al montar. */
    const takeReturnedList = useCallback((): SavedList | null => {
        const list = isReturning() ? readList(currentHref()) : null;
        finishReturn();
        setReturnedList(list);
        return list;
    }, []);

    // Antes de pintar, para que no se vea el salto. "instant": el sitio usa desplazamiento suave
    useBrowserLayoutEffect(() => {
        finishReturn();
        if (returnedList) window.scrollTo({ top: returnedList.scroll, behavior: 'instant' });
    }, [returnedList]);

    const rememberList = useCallback((list: Pick<SavedList, 'firstPage' | 'total' | 'products' | 'searchMeta'>) => {
        const save = () => saveList({ ...list, href: currentHref(), scroll: window.scrollY });
        const onClick = (event: MouseEvent) => {
            if (event.target instanceof Element && event.target.closest('a[href]')) save();
        };
        // También se sale del listado con Enter en el buscador
        const onSubmit = (event: SubmitEvent) => {
            if (event.target instanceof Element && event.target.closest('[role="search"]')) save();
        };
        document.addEventListener('click', onClick, true);
        document.addEventListener('submit', onSubmit, true);
        return () => {
            document.removeEventListener('click', onClick, true);
            document.removeEventListener('submit', onSubmit, true);
        };
    }, []);

    return { returnedList, takeReturnedList, rememberList };
}
