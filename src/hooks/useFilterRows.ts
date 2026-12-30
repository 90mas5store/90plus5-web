'use client';

import { useEffect, useState } from 'react';
import type { FilterRow } from '@/lib/catalog/filterOptions';
import type { FilterRowsContext } from '@/lib/api/filterRows';

/** Datos para armar las opciones de los filtros. Se piden al abrir el panel; null mientras llegan. */
export function useFilterRows(context: FilterRowsContext, enabled: boolean): FilterRow[] | null {
    const key = JSON.stringify(context);
    const [loaded, setLoaded] = useState<{ key: string; rows: FilterRow[] } | null>(null);
    const isMissing = enabled && loaded?.key !== key;

    useEffect(() => {
        if (!isMissing) return;
        let isMounted = true;
        import('@/lib/api')
            .then(({ getFilterRows }) => getFilterRows(JSON.parse(key)))
            .catch((err) => {
                console.error('Error cargando opciones de filtros:', err);
                return [];
            })
            .then((rows) => {
                if (isMounted) setLoaded({ key, rows });
            });
        return () => {
            isMounted = false;
        };
    }, [isMissing, key]);

    return loaded?.key === key ? loaded.rows : null;
}
