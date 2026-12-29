import { CARD } from '@/components/admin/surfaces';
import { STAGE_ACTIONS } from '@/components/admin/nav/adminNav';
import ListRow from '@/components/admin/ui/ListRow';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import type { StageCounts } from '@/lib/orders/stageCounts.server';
import type { OrderStageId } from '@/lib/config/orderStatus';

/** Qué hay que hacer en cada etapa. El nombre sale de ORDER_STAGES. */
const TODO: Partial<Record<OrderStageId, string>> = {
    verificar: 'Revisar la transferencia',
    fabrica: 'Pedirlos al proveedor',
    camino: 'En proveedor o viajando',
    entregar: 'Cobrar el saldo y enviar',
};

export default function StagesCard({ counts }: { counts: StageCounts }) {
    return (
        <section className={CARD}>
            <SectionHeader title="Por hacer" />
            <ul className="divide-y divide-white/[0.06]">
                {STAGE_ACTIONS.map(({ id, label, href, icon: Icon }) => (
                    <ListRow
                        key={id}
                        href={href}
                        title={label}
                        details={[TODO[id]]}
                        icon={<Icon aria-hidden className="h-4 w-4" />}
                        dimmed={counts[id] === 0}
                        value={<span className="text-xl font-black tabular-nums">{counts[id]}</span>}
                    />
                ))}
            </ul>
        </section>
    );
}
