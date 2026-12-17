import { Suspense } from 'react';
import CommunicationsWorkspace from '@/components/admin/communications/CommunicationsWorkspace';

export const dynamic = 'force-dynamic';

export default function AdminComunicacionesPage() {
    return (
        <Suspense
            fallback={
                <div className="max-w-7xl mx-auto py-12 text-center text-xs text-neutral-500">
                    Cargando módulo de comunicaciones...
                </div>
            }
        >
            <CommunicationsWorkspace />
        </Suspense>
    );
}
