'use client';

import { useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { onNavigationStart } from '@/lib/navigation/progress';

/** Si la página no llega en este tiempo, la barra se retira. */
const GIVE_UP_MS = 15_000;

/** Línea superior que confirma el toque mientras llega la página siguiente. */
export default function NavigationProgress() {
    const currentUrl = `${usePathname()}?${useSearchParams()}`;
    const [shownUrl, setShownUrl] = useState(currentUrl);
    const [isLoading, setIsLoading] = useState(false);

    if (shownUrl !== currentUrl) {
        setShownUrl(currentUrl);
        setIsLoading(false);
    }

    useEffect(() => onNavigationStart(() => setIsLoading(true)), []);

    useEffect(() => {
        if (!isLoading) return;
        const timer = setTimeout(() => setIsLoading(false), GIVE_UP_MS);
        return () => clearTimeout(timer);
    }, [isLoading]);

    return (
        <div role="status" className="fixed inset-x-0 top-0 z-[200] h-0.5 pointer-events-none">
            {isLoading && (
                <>
                    <span className="sr-only">Cargando página</span>
                    <span className="block h-full origin-left bg-primary animate-navigation" />
                </>
            )}
        </div>
    );
}
