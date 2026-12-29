'use client';

import { useEffect } from 'react';
import { CARD, PRIMARY } from '@/components/admin/surfaces';

export default function AdminError({ error, reset }: { error: Error; reset: () => void }) {
    useEffect(() => {
        console.error('[admin]', error);
    }, [error]);

    return (
        <section role="alert" className={`${CARD} flex min-h-[50vh] flex-col items-center justify-center text-center`}>
            <h1 className="text-xl font-black tracking-tight text-white">Esta pantalla no se pudo abrir</h1>
            <p className="mt-1 max-w-sm text-sm text-neutral-400">Puede ser la conexión. Lo que ya habías guardado sigue guardado.</p>
            <button type="button" onClick={reset} className={`${PRIMARY} mt-5 min-h-11`}>
                Probar de nuevo
            </button>
        </section>
    );
}
