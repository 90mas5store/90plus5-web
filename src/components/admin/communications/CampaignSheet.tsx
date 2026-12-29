'use client';

import { PRIMARY } from '@/components/admin/surfaces';
import ListRow from '@/components/admin/ui/ListRow';
import { ListEmpty, ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import Sheet from '@/components/admin/ui/Sheet';
import ShowMore from '@/components/admin/ui/ShowMore';
import { useAdminReport } from '@/hooks/useAdminReport';
import { orderNumber } from '@/lib/communications/audience';
import type { CommunicationRecipientInput, EmailCampaignRecipientRow, EmailCampaignSummary, RecipientDeliveryStatus } from '@/lib/communications/types';
import { orderPath } from '@/lib/config/routes';

const DELIVERY: Record<RecipientDeliveryStatus, string> = {
    sent: 'Enviado',
    failed: 'No salió',
    skipped_unsubscribed: 'No quiere promociones',
};

interface CampaignSheetProps {
    campaign: EmailCampaignSummary;
    onWriteAgain: (recipients: CommunicationRecipientInput[]) => void;
    onClose: () => void;
}

/** A quién le llegó un correo, y escribirle otra vez al mismo grupo. */
export default function CampaignSheet({ campaign, onWriteAgain, onClose }: CampaignSheetProps) {
    const { report, failed, retry } = useAdminReport<{ recipients: EmailCampaignRecipientRow[] }>(`/api/admin/communications/campaigns/${campaign.id}`);
    const rows = report?.recipients ?? [];
    const again = rows
        .filter(({ status }) => status !== 'skipped_unsubscribed')
        .map(({ email, customer_name, order_id }) => ({ email, name: customer_name || 'Cliente', orderId: order_id }));

    return (
        <Sheet
            title={campaign.subject}
            onClose={onClose}
            footer={
                again.length > 0 && (
                    <button type="button" onClick={() => onWriteAgain(again)} className={`${PRIMARY} min-h-11 w-full`}>
                        Escribirles otra vez
                    </button>
                )
            }
        >
            <div className="overflow-y-auto px-5">
                {failed ? (
                    <LoadFailed onRetry={retry} />
                ) : !report ? (
                    <ListLoading label="Cargando a quién le llegó" />
                ) : rows.length === 0 ? (
                    <ListEmpty title="No quedó registrado a quién le llegó" />
                ) : (
                    <ShowMore items={rows} first={10}>
                        {(shown) => (
                            <ul className="divide-y divide-white/[0.06]">
                                {shown.map(({ id, customer_name, email, order_id, status, error_message }) => (
                                    <ListRow
                                        key={id}
                                        title={customer_name || 'Cliente'}
                                        details={[DELIVERY[status], status === 'failed' && error_message, email, order_id && orderNumber(order_id)]}
                                        href={order_id ? orderPath(order_id) : undefined}
                                    />
                                ))}
                            </ul>
                        )}
                    </ShowMore>
                )}
            </div>
        </Sheet>
    );
}
