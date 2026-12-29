'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { requestLeave } from '@/lib/navigation/leaveGuard';

/** La pestaña vive en `?tab=`: al recargar o volver, la pantalla sigue donde estaba. La primera es la que abre. */
export function useTabQuery<T extends string>(keys: readonly T[]) {
    const query = useSearchParams().get('tab');
    const fromQuery = keys.find((key) => key === query) ?? keys[0];
    const [active, setActive] = useState<T>(fromQuery);
    const [lastQuery, setLastQuery] = useState(query);
    if (query !== lastQuery) {
        setLastQuery(query);
        setActive(fromQuery);
    }

    const open = (tab: T) =>
        requestLeave(() => {
            setActive(tab);
            window.history.replaceState(null, '', `?${new URLSearchParams({ tab })}`);
        });
    return [active, open] as const;
}
