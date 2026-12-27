import { createAdminClient } from '@/lib/supabase/admin';
import {
    INITIAL_ORDER_POLICY,
    ORDER_POLICY_KEY,
    orderPolicySchema,
    type OrderPolicy,
} from '@/lib/config/orderPolicy';

let lastKnown: OrderPolicy | null = null;

/**
 * Reglas vigentes para calcular dinero. Lanza un error si no se pueden leer:
 * es preferible que el cliente reintente a cobrarle un monto equivocado.
 */
export async function requireOrderPolicy(): Promise<OrderPolicy> {
    const { data, error } = await createAdminClient()
        .from('store_settings')
        .select('value')
        .eq('key', ORDER_POLICY_KEY)
        .maybeSingle();

    if (error) throw new Error(`No se pudieron leer las reglas del pedido: ${error.message}`);

    lastKnown = data?.value ? orderPolicySchema.parse(data.value) : INITIAL_ORDER_POLICY;
    return lastKnown;
}

/** Reglas vigentes para mostrar textos. Si la base falla, usa las últimas leídas. */
export async function getOrderPolicy(): Promise<OrderPolicy> {
    try {
        return await requireOrderPolicy();
    } catch (error) {
        console.error('[orderPolicy]', error);
        return lastKnown ?? INITIAL_ORDER_POLICY;
    }
}
