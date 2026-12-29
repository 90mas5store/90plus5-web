import type { OrderCode } from './orderCode';
import { createAdminClient } from '@/lib/supabase/admin';

/** UUID del pedido que corresponde al código, o null si no existe. Lanza si no se pudo consultar. */
export async function findOrderId(code: OrderCode): Promise<string | null> {
    const orders = createAdminClient().from('orders').select('id');
    const { data, error } = await (code.kind === 'uuid'
        ? orders.eq('id', code.id)
        : orders.gte('id', code.minId).lte('id', code.maxId)
    ).is('archived_at', null).limit(1);
    if (error) throw new Error(`No se pudo buscar el pedido: ${error.message}`);
    return data?.[0]?.id ?? null;
}
