'use client';

import { Suspense, useState, type ReactNode } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Package, Zap } from 'lucide-react';
import AnalyticsScreen from '@/components/admin/analytics/AnalyticsScreen';
import CustomersScreen from '@/components/admin/clientes/CustomersScreen';
import { ORDER_TABS } from '@/components/admin/nav/pageTabs';
import QuickSaleSheet from '@/components/admin/orders/quick-sale/QuickSaleSheet';
import { CARD, PRIMARY } from '@/components/admin/surfaces';
import { ListLoading } from '@/components/admin/ui/ListState';
import PageHeader from '@/components/admin/ui/PageHeader';
import PageTabs from '@/components/admin/ui/PageTabs';
import { parseOperacionesTab, type OperacionesTab } from './types';

interface OperacionesHubClientProps {
    /** Lo que el servidor preparó para la pestaña de la dirección: Pedidos o Camisas. */
    content: ReactNode;
}

const Loading = () => (
    <div className={CARD}>
        <ListLoading label="Cargando" />
    </div>
);

function Hub({ content }: OperacionesHubClientProps) {
    const urlTab = parseOperacionesTab(useSearchParams().get('tab'));
    const router = useRouter();
    const pathname = usePathname();
    const [active, setActive] = useState<OperacionesTab>(urlTab);
    const [lastUrlTab, setLastUrlTab] = useState(urlTab);
    const [selling, setSelling] = useState(false);
    if (urlTab !== lastUrlTab) {
        setLastUrlTab(urlTab);
        setActive(urlTab);
    }

    const open = (tab: OperacionesTab) => {
        setActive(tab);
        // Los filtros de Pedidos no aplican a las otras pestañas
        router.replace(tab === 'orders' ? pathname : `${pathname}?${new URLSearchParams({ tab })}`, { scroll: false });
    };

    return (
        <div className="space-y-4 sm:space-y-6">
            <PageHeader icon={Package} title="Pedidos y camisas" description="Vender, pedir a fábrica, recibir y entregar.">
                <button type="button" onClick={() => setSelling(true)} className={PRIMARY}>
                    <Zap aria-hidden className="h-4 w-4" />
                    Venta rápida
                </button>
            </PageHeader>
            <PageTabs label="Pedidos y camisas" tabs={ORDER_TABS} active={active} onChange={open} />
            {active === 'clientes' && <CustomersScreen />}
            {active === 'analiticas' && <AnalyticsScreen />}
            {(active === 'orders' || active === 'camisas') && (active === urlTab ? content : <Loading />)}
            <QuickSaleSheet isOpen={selling} onClose={() => setSelling(false)} onSuccess={() => router.refresh()} />
        </div>
    );
}

export function OperacionesHubClient(props: OperacionesHubClientProps) {
    return (
        <Suspense fallback={<Loading />}>
            <Hub {...props} />
        </Suspense>
    );
}
