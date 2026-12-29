import { useCallback, useEffect, useRef, useState } from 'react';

/** Algo que se pide al abrir la pantalla: los datos, en qué estado está y cómo volver a pedirlo. */
export function useLoaded<T>(read: () => Promise<T>) {
    const reader = useRef(read);
    const [data, setData] = useState<T | null>(null);
    const [failed, setFailed] = useState(false);

    const request = useCallback(
        () =>
            reader
                .current()
                .then((loaded) => {
                    setFailed(false);
                    setData(loaded);
                })
                .catch((error: unknown) => {
                    console.error('[carga]', error);
                    setFailed(true);
                }),
        [],
    );

    useEffect(() => {
        void request();
    }, [request]);

    const load = useCallback(() => {
        setFailed(false);
        return request();
    }, [request]);

    const state: 'loading' | 'ready' | 'failed' = failed ? 'failed' : data ? 'ready' : 'loading';
    return { data, setData, state, load };
}
