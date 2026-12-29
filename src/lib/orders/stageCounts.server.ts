import type { SupabaseClient } from '@supabase/supabase-js';
import { ORDER_STAGES, withLegacyStatuses, type OrderStageId } from '@/lib/config/orderStatus';

export type StageCounts = Record<OrderStageId, number>;

/** Pedidos activos en cada etapa. Lo usan Inicio y las pestañas de Pedidos, así siempre coinciden. */
export async function countOrdersByStage(supabase: SupabaseClient): Promise<StageCounts> {
    const entries = await Promise.all(
        ORDER_STAGES.map(async (stage) => {
            const { count } = await supabase
                .from('orders')
                .select('id', { count: 'exact', head: true })
                .is('archived_at', null)
                .in('status', withLegacyStatuses(stage.statuses));
            return [stage.id, count ?? 0] as const;
        })
    );
    return Object.fromEntries(entries) as StageCounts;
}
