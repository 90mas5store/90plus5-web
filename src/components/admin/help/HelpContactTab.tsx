'use client';

import { CARD } from '@/components/admin/surfaces';
import { ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import { useLoaded } from '@/hooks/useLoaded';
import type { HelpCenter } from '@/lib/config/helpCenter';
import type { StoreIdentity } from '@/lib/config/storeIdentity';
import HelpCenterForm from './HelpCenterForm';
import StoreIdentityForm from './StoreIdentityForm';

async function loadHelp(): Promise<{ help: HelpCenter; identity: StoreIdentity }> {
    const res = await fetch('/api/admin/settings/help');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
}

/** Preguntas frecuentes, horario y datos legales de la tienda. */
export default function HelpContactTab() {
    const { data, state, load } = useLoaded(loadHelp);

    if (!data) {
        return <section className={CARD}>{state === 'failed' ? <LoadFailed onRetry={load} /> : <ListLoading label="Cargando la ayuda" />}</section>;
    }

    return (
        <div className="space-y-4 sm:space-y-6">
            <StoreIdentityForm initial={data.identity} />
            <HelpCenterForm initial={data.help} />
        </div>
    );
}
