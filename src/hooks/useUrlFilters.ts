'use client';

import { useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

/** Filtros que viven en la dirección. Cambiar uno vuelve a la primera página: la que estaba abierta puede no existir. */
export function useUrlFilters() {
    const router = useRouter();
    const pathname = usePathname();
    const params = useSearchParams();
    const [pending, startTransition] = useTransition();

    const set = (changes: Record<string, string | null>) => {
        const next = new URLSearchParams(params.toString());
        if (!('page' in changes)) next.delete('page');
        for (const [key, value] of Object.entries(changes)) {
            if (value) next.set(key, value);
            else next.delete(key);
        }
        const query = next.toString();
        startTransition(() => router.push(query ? `${pathname}?${query}` : pathname, { scroll: false }));
    };

    return { get: (key: string) => params.get(key) ?? '', set, pending };
}
