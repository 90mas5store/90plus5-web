import { LayoutDashboard } from 'lucide-react';
import type { OrderSummary } from '@/components/admin/orders/OrderRow';
import PageHeader from '@/components/admin/ui/PageHeader';
import type { StageCounts } from '@/lib/orders/stageCounts.server';
import RecentOrdersCard from './RecentOrdersCard';
import ShortcutLinks from './ShortcutLinks';
import StagesCard from './StagesCard';
import TodayCard from './TodayCard';

interface HomeScreenProps {
    counts: StageCounts;
    today: { orders: number; sales: number };
    recent: OrderSummary[];
}

export default function HomeScreen({ counts, today, recent }: HomeScreenProps) {
    return (
        <div className="space-y-4 sm:space-y-6">
            <PageHeader icon={LayoutDashboard} title="Inicio" description="Lo que hay que atender y cómo va el día." />
            <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[2fr_3fr]">
                <div className="space-y-4">
                    <StagesCard counts={counts} />
                    <TodayCard {...today} />
                    <ShortcutLinks />
                </div>
                <RecentOrdersCard orders={recent} />
            </div>
        </div>
    );
}
