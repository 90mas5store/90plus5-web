'use client';

import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import ClientesPage from '@/app/admin/(dashboard)/clientes/page';
import AdminAnaliticasPage from '@/app/admin/(dashboard)/analiticas/page';
import { OperacionesHeader } from './OperacionesHeader';
import { OperacionesTabs } from './OperacionesTabs';
import QuickSaleSheet from '@/components/admin/orders/quick-sale/QuickSaleSheet';
import { parseOperacionesTab, type OperacionesTab } from './types';

interface OperacionesHubClientProps {
    /** Lo que el servidor preparó para la pestaña de la dirección: Pedidos o Camisas. */
    content: ReactNode;
}

const SERVER_TABS: readonly OperacionesTab[] = ['orders', 'camisas'];

const TabSkeleton = () => (
    <div className="h-64 rounded-2xl sm:rounded-3xl bg-white/[0.04] animate-pulse" role="status" aria-label="Cargando" />
);

function OperacionesHubContent({ content }: OperacionesHubClientProps) {
    const searchParams = useSearchParams();
    const router = useRouter();
    const pathname = usePathname();
    const urlTab = parseOperacionesTab(searchParams.get('tab'));
    const [activeTab, setActiveTab] = useState<OperacionesTab>(urlTab);
    const [quickSaleOpen, setQuickSaleOpen] = useState(false);

    useEffect(() => {
        setActiveTab(urlTab);
    }, [urlTab]);

    const handleTabChange = (nextTab: OperacionesTab) => {
        setActiveTab(nextTab);
        // Los filtros de Pedidos no aplican a las otras pestañas
        router.replace(nextTab === 'orders' ? pathname : `${pathname}?tab=${nextTab}`, { scroll: false });
    };

    return (
        <div className="space-y-5 sm:space-y-6 max-w-7xl mx-auto">
            <OperacionesHeader onOpenQuickSale={() => setQuickSaleOpen(true)} />

            <OperacionesTabs activeTab={activeTab} onTabChange={handleTabChange} />

            {SERVER_TABS.includes(activeTab) && (activeTab === urlTab ? content : <TabSkeleton />)}
            {activeTab === 'clientes' && <ClientesPage embedded />}
            {activeTab === 'analiticas' && <AdminAnaliticasPage embedded />}

            <QuickSaleSheet
                isOpen={quickSaleOpen}
                onClose={() => setQuickSaleOpen(false)}
                onSuccess={() => router.refresh()}
            />
        </div>
    );
}

export function OperacionesHubClient(props: OperacionesHubClientProps) {
    return (
        <Suspense
            fallback={
                <div className="space-y-5 sm:space-y-6 max-w-7xl mx-auto">
                    <OperacionesHeader />
                    <div className="h-12 rounded-2xl bg-white/[0.04] animate-pulse" />
                </div>
            }
        >
            <OperacionesHubContent {...props} />
        </Suspense>
    );
}
