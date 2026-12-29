'use server'

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { getAdminUser } from '@/lib/auth/getAdminUser';
import { createAdminClient } from '@/lib/supabase/admin';
import { writeAdminLog } from '@/lib/audit/writeAdminLog';
import { ADMIN_LOG } from '@/lib/config/adminLog';
import { sendOrderStatusUpdateEmail } from '@/lib/email';

const schema = z.array(z.object({ id: z.string().uuid(), received: z.number().int().min(0).max(1000) })).min(1).max(300);

/** Resend acepta dos correos por segundo. */
const EMAIL_PAUSE_MS = 550;

const ERRORS: Record<string, string> = {
    ORDER_NOT_WAITING: 'Uno de esos pedidos ya cambió de estado. Actualizá la página y volvé a intentar.',
    ITEM_NOT_FOUND: 'Una de esas camisas ya no está en su pedido. Actualizá la página y volvé a intentar.',
};

interface CompletedOrder { order_id: string; customer_name: string | null; customer_email: string | null }

export interface SetItemsReceivedResult {
    success: boolean;
    error?: string;
    /** Pedidos que quedaron con todas sus camisas y pasaron a «Listo para entrega». */
    completed?: number;
    emailed?: number;
    /** Clientes a los que hay que avisarles a mano: sin correo o con error al enviarlo. */
    notEmailed?: string[];
}

/** Guarda cuántas unidades llegaron de cada artículo. Cada pedido que se completa avanza solo y su cliente recibe un correo. */
export async function setItemsReceived(input: { id: string; received: number }[], undo = false): Promise<SetItemsReceivedResult> {
    const user = await getAdminUser();
    if (!user) return { success: false, error: 'Unauthorized' };

    const parsed = schema.safeParse(input);
    if (!parsed.success) return { success: false, error: 'La selección no es válida.' };

    const { data, error } = await createAdminClient().rpc('set_items_received', { p_items: parsed.data, p_changed_by: user.id });
    if (error) {
        console.error('[set_items_received]', error);
        const known = Object.keys(ERRORS).find((code) => error.message.includes(code));
        return { success: false, error: known ? ERRORS[known] : 'No se pudo guardar la llegada. No se cambió nada.' };
    }

    const orders = (data ?? []) as CompletedOrder[];

    // La llegada ya quedó guardada: un fallo de aquí en adelante se informa, pero no la deshace
    try {
        await writeAdminLog(user.email ?? 'Admin', undo ? ADMIN_LOG.shirtsUndone : ADMIN_LOG.shirtsReceived, {
            items: parsed.data,
            completed_orders: orders.map((o) => o.order_id),
        });
    } catch (logError) {
        console.error('[set_items_received] registro', logError);
    }

    const notEmailed: string[] = [];
    let emailed = 0;
    for (const order of orders) {
        const name = order.customer_name?.trim() || `#${order.order_id.slice(0, 8).toUpperCase()}`;
        if (!order.customer_email) {
            notEmailed.push(name);
            continue;
        }
        if (emailed > 0) await new Promise((resolve) => setTimeout(resolve, EMAIL_PAUSE_MS));
        const sent = await sendOrderStatusUpdateEmail({
            customerName: name,
            customerEmail: order.customer_email,
            orderId: order.order_id,
            status: 'ready_for_delivery',
        });
        // Resend devuelve el error en la respuesta en vez de lanzarlo
        if (sent.success && !sent.data?.error) emailed += 1;
        else notEmailed.push(name);
    }

    for (const path of ['/admin', '/admin/orders', '/admin/contabilidad', '/admin/analiticas']) revalidatePath(path);
    for (const order of orders) revalidatePath(`/admin/orders/${order.order_id}`);

    return { success: true, completed: orders.length, emailed, notEmailed };
}
