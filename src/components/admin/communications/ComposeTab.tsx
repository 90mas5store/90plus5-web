import { ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import { CARD } from '@/components/admin/surfaces';
import AudienceSelector from './AudienceSelector';
import EmailPreviewCard from './EmailPreviewCard';
import MessageComposer from './MessageComposer';
import type { useComposer } from './useComposer';

interface ComposeTabProps {
    composer: ReturnType<typeof useComposer>;
    onSent: () => void;
}

export default function ComposeTab({ composer, onSent }: ComposeTabProps) {
    const { audience, failed, retry, compose, update, selected, setSelected, followup, clear } = composer;
    if (!audience) {
        return <section className={CARD}>{failed ? <LoadFailed onRetry={retry} /> : <ListLoading label="Cargando pedidos y clientes" />}</section>;
    }
    return (
        <div className="grid items-start gap-4 sm:gap-6 lg:grid-cols-12">
            <div className="min-w-0 space-y-4 sm:space-y-6 lg:col-span-7">
                <AudienceSelector
                    audience={audience}
                    campaignType={compose.campaignType}
                    source={compose.audienceSource}
                    onSourceChange={(audienceSource) => update({ audienceSource })}
                    selected={selected}
                    onSelect={setSelected}
                    followup={followup}
                    onClear={clear}
                />
                <MessageComposer value={compose} onChange={update} coupons={audience.coupons} hasOrders={selected.some(({ orderId }) => orderId)} />
            </div>
            <div className="min-w-0 lg:col-span-5">
                <EmailPreviewCard compose={compose} selected={selected} adminEmail={audience.adminEmail} sentToday={audience.sentTodayCount} onSent={onSent} />
            </div>
        </div>
    );
}
