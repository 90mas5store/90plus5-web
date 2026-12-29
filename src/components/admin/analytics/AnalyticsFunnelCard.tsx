import { CARD } from '@/components/admin/surfaces';
import { ListEmpty, ListLoading } from '@/components/admin/ui/ListState';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import type { AnalyticsFunnelStep } from '@/lib/analytics/types';
import Bars from './Bars';
import { formatNumber } from './numbers';

/** Qué revisar según la etapa donde se va más gente. */
const ADVICE: Partial<Record<AnalyticsFunnelStep['id'], string>> = {
    visit: 'Entran pero no abren ninguna camisa. Probá otra colección en la portada o poné primero las que más se venden.',
    product: 'Ven la camisa pero no la agregan. Revisá fotos, precio y que las tallas estén claras.',
    cart: 'Agregan al carrito pero no empiezan a pagar. Recordales que pueden apartar con un anticipo.',
    checkout: 'Llegan a pagar y se van. Revisá que las cuentas de banco y la tarjeta funcionen bien.',
};

function worstStep(funnel: AnalyticsFunnelStep[]): AnalyticsFunnelStep | null {
    const steps = funnel.filter(({ id, dropOffPercentage }) => ADVICE[id] && dropOffPercentage > 0);
    return steps.length > 0 ? steps.reduce((worst, step) => (step.dropOffPercentage > worst.dropOffPercentage ? step : worst)) : null;
}

export default function AnalyticsFunnelCard({ funnel, loading }: { funnel: AnalyticsFunnelStep[]; loading: boolean }) {
    const worst = worstStep(funnel);
    const hasVisits = funnel.some(({ count }) => count > 0);
    return (
        <section className={CARD}>
            <SectionHeader title="De la visita al pedido" description="Cuántas visitas llegan a cada paso." />
            {loading ? (
                <ListLoading label="Cargando pasos" />
            ) : !hasVisits ? (
                <ListEmpty title="Sin visitas en estas fechas" />
            ) : (
                <>
                    <Bars
                        items={funnel.map(({ id, name, description, count, percentage, dropOffPercentage }) => ({
                            key: id,
                            label: name,
                            details: [description, id !== 'visit' && `${percentage}% de las visitas`, dropOffPercentage > 0 && `${dropOffPercentage}% no sigue`],
                            value: formatNumber(count),
                            amount: percentage,
                        }))}
                    />
                    {worst && (
                        <p className="mt-3 border-t border-white/[0.06] pt-3.5 text-sm leading-relaxed text-neutral-300">
                            <span className="font-bold text-white">Donde más se van: {worst.name.toLowerCase()}.</span> {ADVICE[worst.id]}
                        </p>
                    )}
                </>
            )}
        </section>
    );
}
