'use client';

import { useState } from 'react';
import { CheckCircle2, CreditCard, Eye, MessageCircle, Radio, Search, Shirt, ShoppingBag, type LucideIcon } from 'lucide-react';
import { CARD } from '@/components/admin/surfaces';
import { ListEmpty, ListLoading } from '@/components/admin/ui/ListState';
import ListRow from '@/components/admin/ui/ListRow';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import Segmented from '@/components/admin/ui/Segmented';
import ShowMore from '@/components/admin/ui/ShowMore';
import { getCountryFlag } from '@/lib/analytics/geo';
import type { AnalyticsEventType, AnalyticsSummary } from '@/lib/analytics/types';
import { formatDate } from '@/lib/utils';

type RecentEvent = AnalyticsSummary['recentEvents'][number];
type Group = 'shirts' | 'searches';

const EVENTS: Partial<Record<AnalyticsEventType, { label: string; icon: LucideIcon; group?: Group }>> = {
    page_view: { label: 'Vio una página', icon: Eye },
    product_view: { label: 'Vio una camisa', icon: Shirt, group: 'shirts' },
    add_to_cart: { label: 'Agregó al carrito', icon: ShoppingBag, group: 'shirts' },
    whatsapp_click: { label: 'Tocó WhatsApp', icon: MessageCircle, group: 'shirts' },
    checkout_start: { label: 'Empezó a pagar', icon: CreditCard, group: 'shirts' },
    purchase: { label: 'Hizo un pedido', icon: CheckCircle2, group: 'shirts' },
    search: { label: 'Buscó', icon: Search, group: 'searches' },
    matchday_click: { label: 'Tocó el Matchday', icon: Radio, group: 'searches' },
};

const FILTERS: { value: 'all' | Group; label: string }[] = [
    { value: 'all', label: 'Todo' },
    { value: 'shirts', label: 'Camisas' },
    { value: 'searches', label: 'Búsquedas' },
];

const text = (value: unknown) => (typeof value === 'string' || typeof value === 'number' ? String(value) : '');

function eventDetail({ event_type, metadata, path }: RecentEvent): string {
    const meta = metadata ?? {};
    if (event_type === 'search' && meta.searchTerm) return `«${text(meta.searchTerm)}»`;
    const shirt = [text(meta.teamName || meta.equipo), text(meta.productName || meta.modelo)].filter(Boolean).join(' ');
    return [shirt, text(meta.version), text(meta.talla)].filter(Boolean).join(' · ') || path;
}

export default function AnalyticsLiveFeedCard({ recentEvents, loading }: { recentEvents: RecentEvent[]; loading: boolean }) {
    const [filter, setFilter] = useState<'all' | Group>('all');
    const events = recentEvents.filter(({ event_type }) => filter === 'all' || EVENTS[event_type]?.group === filter);
    return (
        <section className={CARD}>
            <SectionHeader title="Lo último que pasó" description="Lo que hicieron las visitas más recientes." />
            <Segmented label="Qué mostrar" options={FILTERS} value={filter} onChange={(value) => setFilter(value)} className="mb-2" />
            {loading ? (
                <ListLoading label="Cargando lo último" />
            ) : events.length === 0 ? (
                <ListEmpty title="Nada de esto en estas fechas" />
            ) : (
                <ShowMore key={filter} items={events} first={8}>
                    {(shown) => (
                        <ul className="divide-y divide-white/[0.06]">
                            {shown.map((event) => {
                                const { label, icon: Icon } = EVENTS[event.event_type] ?? { label: event.event_type, icon: Eye };
                                return (
                                    <ListRow
                                        key={event.id}
                                        icon={<Icon aria-hidden className="h-4 w-4" />}
                                        title={label}
                                        details={[eventDetail(event), formatDate(event.created_at, true), event.city && `${event.country ? `${getCountryFlag(event.country)} ` : ''}${event.city}`]}
                                    />
                                );
                            })}
                        </ul>
                    )}
                </ShowMore>
            )}
        </section>
    );
}
