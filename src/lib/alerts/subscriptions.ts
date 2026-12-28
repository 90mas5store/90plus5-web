import { z } from 'zod';
import { getCatalogEntity } from '@/lib/catalog/catalogEntities';
import { isPathSlug } from '@/lib/seo/catalogRoutes';

/** Qué pide el cliente: el próximo cierre o los modelos nuevos de un equipo. */
export const subscriptionSchema = z.discriminatedUnion('topic', [
    z.object({ topic: z.literal('closing') }),
    z.object({ topic: z.literal('team'), teamSlug: z.string().max(100).refine(isPathSlug, 'Equipo inválido') }),
]);
export type SubscriptionRequest = z.infer<typeof subscriptionSchema>;

export interface SubscriptionTarget {
    /** "el próximo cierre de pedidos" o "modelos nuevos de Real Madrid" */
    label: string;
    /** Como lo guarda el aviso; vacío si no es de un equipo. */
    teamSlug: string;
}

/** Busca el equipo igual que su página (sin importar mayúsculas). Null si no existe. */
export async function resolveSubscription(request: SubscriptionRequest): Promise<SubscriptionTarget | null> {
    if (request.topic === 'closing') return { label: 'el próximo cierre de pedidos', teamSlug: '' };
    const team = await getCatalogEntity('equipo', request.teamSlug);
    return team && { label: `modelos nuevos de ${team.name}`, teamSlug: team.slug };
}
