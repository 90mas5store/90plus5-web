'use client';

import { useState } from 'react';
import { CARD } from '@/components/admin/surfaces';
import { ListEmpty } from '@/components/admin/ui/ListState';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import Segmented from '@/components/admin/ui/Segmented';
import ShowMore from '@/components/admin/ui/ShowMore';
import { getStatusLabel } from '@/lib/config/orderStatus';
import { formatDate } from '@/lib/utils';
import OrderNotes from './OrderNotes';
import type { OrderNoteItem, OrderStatusHistoryItem } from './types';

interface OrderActivityTabsProps {
    orderId: string;
    notes: OrderNoteItem[];
    history: OrderStatusHistoryItem[];
    adminEmail: string;
}

type View = 'notes' | 'history';

const VIEWS: { value: View; label: string }[] = [
    { value: 'notes', label: 'Notas' },
    { value: 'history', label: 'Etapas' },
];

function History({ items }: { items: OrderStatusHistoryItem[] }) {
    if (items.length === 0) return <ListEmpty title="Todavía no cambió de etapa" />;
    return (
        <ShowMore items={items}>
            {(shown) => (
                <ol className="divide-y divide-white/[0.06]">
                    {shown.map(({ id, old_status, new_status, created_at }) => (
                        <li key={id} className="py-3">
                            <p className="text-sm font-semibold text-white">{getStatusLabel(new_status)}</p>
                            <p className="mt-0.5 text-xs text-neutral-400" suppressHydrationWarning>
                                {[formatDate(created_at), old_status && `Antes: ${getStatusLabel(old_status)}`].filter(Boolean).join(' · ')}
                            </p>
                        </li>
                    ))}
                </ol>
            )}
        </ShowMore>
    );
}

export default function OrderActivityTabs({ orderId, notes, history, adminEmail }: OrderActivityTabsProps) {
    const [view, setView] = useState<View>('notes');
    return (
        <section className={CARD}>
            <SectionHeader title="Notas y etapas" description="Solo las ve el equipo." />
            <Segmented label="Qué ver" options={VIEWS} value={view} onChange={(next) => setView(next)} className="mb-4" />
            <div hidden={view !== 'notes'}>
                <OrderNotes orderId={orderId} initialNotes={notes} adminEmail={adminEmail} />
            </div>
            {view === 'history' && <History items={history} />}
        </section>
    );
}
