/**
 * Estados del pedido dentro del panel. Única fuente para etiquetas, orden, pestañas, conteos y filtros.
 * (Lo que lee el cliente vive en `src/lib/orders/customerStatus.ts`.)
 */

/** Recorrido normal de un pedido, en orden. Son los valores que guarda la base de datos. */
export const ORDER_STATUS_SEQUENCE = [
    'pending_payment_50',
    'deposit_paid',
    'processing',
    'in_transit',
    'ready_for_delivery',
    'pending_second_payment',
    'shipped_to_costumer',
    'completed',
] as const;

export type OrderStatus = (typeof ORDER_STATUS_SEQUENCE)[number] | 'Cancelled';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
    pending_payment_50: 'Por verificar',
    deposit_paid: 'Anticipo confirmado',
    processing: 'En proveedor',
    in_transit: 'En tránsito',
    ready_for_delivery: 'Listo para entrega',
    pending_second_payment: 'Pendiente saldo',
    shipped_to_costumer: 'Enviado al cliente',
    completed: 'Entregado',
    Cancelled: 'Cancelado',
};

/** Valores antiguos que todavía pueden venir en un pedido, con su equivalente actual. */
const LEGACY_STATUS = new Map<string, OrderStatus>([
    ['payment_verified', 'deposit_paid'],
    ['shipped_to_hn', 'in_transit'],
    ['in_customs', 'in_transit'],
    ['paid_full', 'completed'],
    ['cancelled', 'Cancelled'],
]);

/** Todos los valores que acepta la base de datos. */
export const ALL_ORDER_STATUSES: string[] = [...ORDER_STATUS_SEQUENCE, 'Cancelled', ...LEGACY_STATUS.keys()];

export const isCurrentStatus = (status: string): status is OrderStatus =>
    status === 'Cancelled' || (ORDER_STATUS_SEQUENCE as readonly string[]).includes(status);

export function normalizeOrderStatus(status: string): string {
    return LEGACY_STATUS.get(status) ?? status;
}

export function getStatusLabel(status: string): string {
    if (status === 'in_customs') return 'En aduana';
    const current = normalizeOrderStatus(status);
    return isCurrentStatus(current) ? ORDER_STATUS_LABELS[current] : status;
}

/** Agrega los valores antiguos equivalentes: ningún pedido queda fuera de una búsqueda por estado. */
export function withLegacyStatuses(statuses: readonly OrderStatus[]): string[] {
    const legacy = [...LEGACY_STATUS].filter(([, current]) => statuses.includes(current)).map(([old]) => old);
    return [...statuses, ...legacy];
}

export interface OrderStage {
    id: string;
    label: string;
    /** Versión corta para la pestaña. */
    tab: string;
    statuses: readonly OrderStatus[];
}

/** Etapas de trabajo. Entre todas cubren todos los estados: cada pedido aparece en una y solo una. */
export const ORDER_STAGES = [
    { id: 'verificar', label: 'Por verificar', tab: 'Verificar', statuses: ['pending_payment_50'] },
    { id: 'fabrica', label: 'Para fábrica', tab: 'Fábrica', statuses: ['deposit_paid'] },
    { id: 'camino', label: 'En camino', tab: 'En camino', statuses: ['processing', 'in_transit'] },
    { id: 'entregar', label: 'Por entregar', tab: 'Entregar', statuses: ['ready_for_delivery', 'pending_second_payment'] },
    { id: 'enviados', label: 'Enviados', tab: 'Enviados', statuses: ['shipped_to_costumer'] },
    { id: 'entregados', label: 'Entregados', tab: 'Entregados', statuses: ['completed'] },
    { id: 'cancelados', label: 'Cancelados', tab: 'Cancelados', statuses: ['Cancelled'] },
] as const satisfies readonly OrderStage[];

export type OrderStageId = (typeof ORDER_STAGES)[number]['id'];

export const stageHref = (id: OrderStageId) => `/admin/orders?status=${id}`;

/** Estados que pide `?status=`: una etapa o un estado suelto. `null` si no hay filtro o no existe. */
export function resolveStatusFilter(value: string | null | undefined): string[] | null {
    if (!value) return null;
    const stage = ORDER_STAGES.find((s) => s.id === value);
    if (stage) return withLegacyStatuses(stage.statuses);
    const status = normalizeOrderStatus(value);
    return isCurrentStatus(status) ? withLegacyStatuses([status]) : null;
}
