'use client';

import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type { HelpCenter } from '@/lib/config/helpCenter';
import type { StoreIdentity } from '@/lib/config/storeIdentity';
import HelpCenterForm from './HelpCenterForm';
import StoreIdentityForm from './StoreIdentityForm';

/** Preguntas frecuentes, horario y datos legales de la tienda. */
export default function HelpContactTab() {
    const [data, setData] = useState<{ help: HelpCenter; identity: StoreIdentity } | null>(null);
    const [loadError, setLoadError] = useState(false);

    useEffect(() => {
        fetch('/api/admin/settings/help')
            .then(async (res) => {
                if (!res.ok) throw new Error();
                setData(await res.json());
            })
            .catch(() => setLoadError(true));
    }, []);

    if (loadError) {
        return (
            <p className="py-10 text-center text-sm text-neutral-400">
                No se pudo cargar la ayuda. Recargá la página para intentarlo de nuevo.
            </p>
        );
    }
    if (!data) return <Loader2 className="w-6 h-6 mx-auto my-10 animate-spin text-neutral-400" aria-label="Cargando" />;

    return (
        <div className="space-y-4 sm:space-y-6">
            <StoreIdentityForm initial={data.identity} />
            <HelpCenterForm initial={data.help} />
        </div>
    );
}
