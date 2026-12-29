'use client';

import { useState } from 'react';
import { CARD } from '@/components/admin/surfaces';
import ListRow from '@/components/admin/ui/ListRow';
import { ListEmpty, ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import Pager from '@/components/admin/ui/Pager';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import { useAdminReport } from '@/hooks/useAdminReport';
import { pageOf } from '@/lib/admin/pagedList';
import { countOf } from '@/lib/utils';
import { TEMPLATE_LABELS, type CommunicationRecipientInput, type EmailCampaignSummary } from '@/lib/communications/types';
import { formatDate } from '@/lib/utils';
import CampaignSheet from './CampaignSheet';

const PAGE_SIZE = 10;

interface CampaignHistoryListProps {
    onWriteAgain: (campaign: EmailCampaignSummary, recipients: CommunicationRecipientInput[]) => void;
}

export default function CampaignHistoryList({ onWriteAgain }: CampaignHistoryListProps) {
    const { report, failed, retry } = useAdminReport<{ campaigns: EmailCampaignSummary[] }>('/api/admin/communications/campaigns');
    const [wantedPage, setPage] = useState(1);
    const [open, setOpen] = useState<EmailCampaignSummary | null>(null);
    const campaigns = report?.campaigns ?? [];
    const { rows, page, totalPages } = pageOf(campaigns, wantedPage, PAGE_SIZE);

    return (
        <section className={CARD}>
            <SectionHeader title="Correos enviados" count={report && campaigns.length} description="Tocá uno para ver a quién le llegó o escribirle otra vez al mismo grupo." />
            {failed ? (
                <LoadFailed onRetry={retry} />
            ) : !report ? (
                <ListLoading label="Cargando correos enviados" />
            ) : campaigns.length === 0 ? (
                <ListEmpty title="Todavía no has enviado correos">Se arman en Redactar.</ListEmpty>
            ) : (
                <>
                    <ul className="divide-y divide-white/[0.06]">
                        {rows.map((campaign) => (
                            <ListRow
                                key={campaign.id}
                                title={campaign.subject}
                                details={[
                                    formatDate(campaign.created_at, true),
                                    TEMPLATE_LABELS[campaign.template_key],
                                    countOf(campaign.sent_count, 'enviado'),
                                    campaign.failed_count > 0 && countOf(campaign.failed_count, 'no salió', 'no salieron'),
                                    campaign.skipped_unsubscribed > 0 && `${campaign.skipped_unsubscribed} sin promociones`,
                                ]}
                                onOpen={() => setOpen(campaign)}
                            />
                        ))}
                    </ul>
                    <Pager page={page} totalPages={totalPages} onChange={setPage} />
                </>
            )}
            {open && <CampaignSheet campaign={open} onClose={() => setOpen(null)} onWriteAgain={(recipients) => onWriteAgain(open, recipients)} />}
        </section>
    );
}
