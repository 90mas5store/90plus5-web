'use client';

import { useSearchParams } from 'next/navigation';
import { BellRing, History, Mail, PenLine, UserX } from 'lucide-react';
import PageHeader from '@/components/admin/ui/PageHeader';
import PageTabs, { type PageTab } from '@/components/admin/ui/PageTabs';
import { useTabQuery } from '@/hooks/useTabQuery';
import AutomaticAlertsTab from './AutomaticAlertsTab';
import CampaignHistoryList from './CampaignHistoryList';
import ComposeTab from './ComposeTab';
import UnsubscribesManager from './UnsubscribesManager';
import { useComposer } from './useComposer';

type Tab = 'redactar' | 'avisos' | 'historial' | 'bajas';

const TABS: readonly PageTab<Tab>[] = [
    { key: 'redactar', label: 'Redactar', icon: PenLine },
    { key: 'avisos', label: 'Automáticos', icon: BellRing },
    { key: 'historial', label: 'Historial', icon: History },
    { key: 'bajas', label: 'Bajas', icon: UserX },
];
const TAB_KEYS = TABS.map(({ key }) => key);

export default function CommunicationsWorkspace() {
    const composer = useComposer(useSearchParams().get('orderId'));
    const [tab, openTab] = useTabQuery(TAB_KEYS);

    return (
        <div className="mx-auto max-w-7xl space-y-4 sm:space-y-6">
            <PageHeader icon={Mail} title="Comunicaciones" description="Correos a tus clientes: sobre su pedido o para promocionar algo." />
            <PageTabs label="Comunicaciones" tabs={TABS} active={tab} onChange={openTab} />
            {tab === 'redactar' && (
                <ComposeTab
                    composer={composer}
                    onSent={() => {
                        composer.clear();
                        composer.retry();
                        openTab('historial');
                    }}
                />
            )}
            {tab === 'avisos' && <AutomaticAlertsTab />}
            {tab === 'historial' && (
                <CampaignHistoryList
                    onWriteAgain={(campaign, recipients) => {
                        composer.writeAgain(campaign, recipients);
                        openTab('redactar');
                    }}
                />
            )}
            {tab === 'bajas' && <UnsubscribesManager />}
        </div>
    );
}
