'use client';

import { useRouter } from 'next/navigation';
import { hasInternalHistory } from '@/lib/navigation/internalHistory';

/** "Volver" dentro de la tienda; si no hay página anterior nuestra, va a `fallbackHref`. */
export function useBackNavigation(fallbackHref: string): () => void {
    const router = useRouter();
    return () => (hasInternalHistory() ? router.back() : router.push(fallbackHref));
}
