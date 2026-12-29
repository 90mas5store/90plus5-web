import { MessageCircle } from 'lucide-react';
import { CARD } from '@/components/admin/surfaces';
import ListRow from '@/components/admin/ui/ListRow';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import ShowMore from '@/components/admin/ui/ShowMore';
import { formatLempiras } from '@/lib/accounting/report';
import { getCountryFlag } from '@/lib/analytics/geo';
import type { AnalyticsWhatsAppClickItem } from '@/lib/analytics/types';
import { formatDate } from '@/lib/utils';

/** Qué camisa estaban viendo cuando tocaron el botón de WhatsApp. */
export default function WhatsAppClicksCard({ clicks }: { clicks: AnalyticsWhatsAppClickItem[] }) {
    if (clicks.length === 0) return null;
    return (
        <section className={CARD}>
            <SectionHeader title="Tocaron WhatsApp" count={clicks.length} description="La camisa que estaban viendo y lo que habían elegido." />
            <ShowMore items={clicks} first={5}>
                {(shown) => (
                    <ul className="divide-y divide-white/[0.06]">
                        {shown.map(({ id, teamName, productName, version, size, dorsal, patch, price, city, country, created_at }) => (
                            <ListRow
                                key={id}
                                icon={<MessageCircle aria-hidden className="h-4 w-4" />}
                                title={[teamName, productName].filter(Boolean).join(' ')}
                                details={[version, size && `Talla ${size}`, dorsal, patch, formatDate(created_at, true), city && `${country ? `${getCountryFlag(country)} ` : ''}${city}`]}
                                value={price ? formatLempiras(price) : undefined}
                            />
                        ))}
                    </ul>
                )}
            </ShowMore>
        </section>
    );
}
