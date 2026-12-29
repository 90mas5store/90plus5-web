'use client';

import CountTabs from '@/components/admin/ui/CountTabs';
import { useUrlFilters } from '@/hooks/useUrlFilters';
import { normalizeOrderStatus, ORDER_STAGES } from '@/lib/config/orderStatus';
import type { StageCounts } from '@/lib/orders/stageCounts.server';

export default function OrderStageTabs({ counts }: { counts: StageCounts }) {
    const { get, set, pending } = useUrlFilters();
    const current = get('status');
    const stage = ORDER_STAGES.find(({ id, statuses }) => id === current || (statuses as readonly string[]).includes(normalizeOrderStatus(current)));
    const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
    return (
        <CountTabs
            label="Etapas de los pedidos"
            tabs={[{ key: '', label: 'Todos', count: total }, ...ORDER_STAGES.map(({ id, tab, label }) => ({ key: id, label: tab, name: label, count: counts[id] }))]}
            active={stage?.id ?? ''}
            onChange={(key) => set({ status: key })}
            disabled={pending}
            columns="grid-cols-4 lg:grid-cols-8"
        />
    );
}
