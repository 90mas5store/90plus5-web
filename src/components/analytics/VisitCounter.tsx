'use client';

import { useEffect } from 'react';
import { isAnalyticsExcluded } from '@/lib/analytics/exclusion';

/** En memoria: moverse por la tienda no vuelve a contar, y no queda nada en el aparato. */
let counted = false;

/** Una visita es llegar desde afuera: ni recargar, ni volver atrás, ni abrir otra pestaña de la tienda. */
function isArrival(navigation?: PerformanceNavigationTiming): boolean {
    if (navigation && navigation.type !== 'navigate') return false;
    return !document.referrer || new URL(document.referrer).host !== window.location.host;
}

/**
 * Suma uno al total de visitas del día, también si no se dio permiso de medición.
 * Por eso solo manda el sitio de donde llegó: nada que diga quién es ni qué vio.
 */
export default function VisitCounter() {
    useEffect(() => {
        if (counted || window.location.pathname.startsWith('/admin') || isAnalyticsExcluded()) return;
        counted = true;
        const [navigation] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
        if (!isArrival(navigation)) return;
        // La dirección con la que entró: el catálogo limpia la suya apenas carga y borra la marca del canal
        const { searchParams } = new URL(navigation?.name || window.location.href);
        fetch('/api/analytics/visit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                referrer: document.referrer ? new URL(document.referrer).origin : null,
                utmSource: searchParams.get('utm_source')?.slice(0, 100) ?? null,
            }),
            keepalive: true,
            // Sin cookies de otros usos. La del equipo ya se revisó arriba
            credentials: 'omit',
        }).catch(() => { /* perder una visita no afecta al cliente */ });
    }, []);

    return null;
}
