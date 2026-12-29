'use client';

import { CARD } from '@/components/admin/surfaces';
import IconButton from '@/components/admin/ui/IconButton';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import Segmented from '@/components/admin/ui/Segmented';
import ShowMore from '@/components/admin/ui/ShowMore';
import { LABEL, NOTICE, TEXT_BUTTON } from '@/components/admin/ui/styles';
import { X } from 'lucide-react';
import { addRecipients, CUSTOMER_FILTERS, customerCandidate, ORDER_FILTERS, orderCandidate, orderNumber, recipientKey } from '@/lib/communications/audience';
import type { AudiencePayload, AudienceSource, CampaignType, CommunicationRecipientInput } from '@/lib/communications/types';
import CandidateList from './CandidateList';
import ManualRecipients from './ManualRecipients';

const SOURCES = [
    { value: 'orders', label: 'Pedidos' },
    { value: 'customers', label: 'Clientes' },
    { value: 'manual', label: 'A mano' },
] as const;

interface AudienceSelectorProps {
    audience: AudiencePayload;
    campaignType: CampaignType;
    source: AudienceSource;
    onSourceChange: (source: AudienceSource) => void;
    selected: CommunicationRecipientInput[];
    onSelect: (recipients: CommunicationRecipientInput[]) => void;
    /** Asunto del correo anterior, cuando se le vuelve a escribir a un grupo. */
    followup: string | null;
    onClear: () => void;
}

export default function AudienceSelector({ audience, campaignType, source, onSourceChange, selected, onSelect, followup, onClear }: AudienceSelectorProps) {
    const add = (recipients: CommunicationRecipientInput[]) => onSelect(addRecipients(selected, recipients));
    const remove = (recipient: CommunicationRecipientInput) => {
        const key = recipientKey(recipient);
        onSelect(selected.filter((other) => recipientKey(other) !== key));
    };
    const list = { selected, blockUnsubscribed: campaignType === 'marketing', onAdd: add, onRemove: remove };

    return (
        <section className={CARD}>
            <SectionHeader title="1. Para quién" count={selected.length || null}>
                {selected.length > 0 && (
                    <button type="button" onClick={onClear} className={TEXT_BUTTON}>
                        Quitar todos
                    </button>
                )}
            </SectionHeader>
            {followup && <p className={`${NOTICE} mb-3`}>Le escribís de nuevo al grupo de «{followup}». Podés sumar o quitar personas.</p>}
            <Segmented label="De dónde los elegís" options={SOURCES} value={source === 'followup' ? 'orders' : source} onChange={onSourceChange} className="mb-3" />

            {source === 'manual' ? (
                <ManualRecipients onAdd={add} />
            ) : source === 'customers' ? (
                <CandidateList key="customers" rows={audience.customers} filters={CUSTOMER_FILTERS} toCandidate={customerCandidate} searchPlaceholder="Buscar por nombre o correo" {...list} />
            ) : (
                <CandidateList key="orders" rows={audience.orders} filters={ORDER_FILTERS} toCandidate={orderCandidate} searchPlaceholder="Buscar por cliente, pedido o camisa" {...list} />
            )}

            {selected.length > 0 && (
                <div className="mt-4 border-t border-white/[0.06] pt-4">
                    <p className={LABEL}>Les va a llegar</p>
                    <ShowMore items={selected} first={3}>
                        {(shown) => (
                            <ul className="divide-y divide-white/[0.06]">
                                {shown.map((recipient) => (
                                    <li key={recipientKey(recipient)} className="flex items-center gap-2">
                                        <p className="min-w-0 flex-1 break-words text-xs text-neutral-400">
                                            <span className="font-bold text-white">{recipient.name}</span>
                                            {[recipient.email, recipient.orderId && orderNumber(recipient.orderId)].filter(Boolean).map((text) => ` · ${text}`)}
                                        </p>
                                        <IconButton icon={X} label={`Quitar a ${recipient.name}`} onClick={() => remove(recipient)} />
                                    </li>
                                ))}
                            </ul>
                        )}
                    </ShowMore>
                </div>
            )}
        </section>
    );
}
