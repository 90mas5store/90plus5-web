'use client';

import { useEffect, useState } from 'react';

/** ¿Está encendido el aviso del carrito? Mientras no se sepa, no se ofrece. */
export function useCartAlertAvailable() {
    const [available, setAvailable] = useState(false);

    useEffect(() => {
        let mounted = true;
        fetch('/api/alerts')
            .then((res) => (res.ok ? res.json() : null))
            .then((alerts) => mounted && setAvailable(Boolean(alerts?.cart)))
            .catch(() => {});
        return () => {
            mounted = false;
        };
    }, []);

    return available;
}
