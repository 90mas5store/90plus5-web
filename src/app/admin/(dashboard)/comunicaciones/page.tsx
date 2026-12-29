import { Suspense } from 'react';
import CommunicationsWorkspace from '@/components/admin/communications/CommunicationsWorkspace';
import { ListLoading } from '@/components/admin/ui/ListState';

export const dynamic = 'force-dynamic';

export default function AdminComunicacionesPage() {
    return (
        <Suspense fallback={<ListLoading label="Cargando comunicaciones" />}>
            <CommunicationsWorkspace />
        </Suspense>
    );
}
