interface CustomerStatus {
    label: string;
    /** Avance del pedido, de 0 a 100. */
    progress: number;
    desc: string;
}

const IN_TRANSIT: CustomerStatus = {
    label: 'En camino a Honduras',
    progress: 50,
    desc: 'Tu pedido ya viene viajando. Te avisamos por WhatsApp apenas llegue al país.',
};

const SENT: CustomerStatus = {
    label: 'Va hacia vos',
    progress: 87,
    desc: 'Tu pedido ya salió a la dirección que nos diste. Tené a mano tu teléfono.',
};

const CANCELLED: CustomerStatus = {
    label: 'Pedido cancelado',
    progress: 0,
    desc: 'Este pedido ya no está en proceso. Si no lo esperabas, escribinos.',
};

/** Cómo se le cuenta al cliente cada estado del pedido (rastreo y Mis pedidos). */
export const CUSTOMER_ORDER_STATUS: Record<string, CustomerStatus> = {
    pending_payment_50: {
        label: 'Falta tu anticipo',
        progress: 12,
        desc: 'Ya tenemos tu pedido. Apenas confirmemos tu anticipo, lo encargamos.',
    },
    deposit_paid: {
        label: 'Anticipo confirmado',
        progress: 25,
        desc: 'Recibimos tu anticipo. Tu pedido entra en el próximo cierre.',
    },
    processing: {
        label: 'Encargado',
        progress: 37,
        desc: 'Ya encargamos tu pedido y lo están preparando.',
    },
    shipped_to_hn: IN_TRANSIT,
    in_transit: IN_TRANSIT,
    ready_for_delivery: {
        label: 'Ya está en Honduras',
        progress: 62,
        desc: '¡Ya lo tenemos! Lo revisamos y te escribimos para coordinar la entrega.',
    },
    pending_second_payment: {
        label: 'Falta tu saldo',
        progress: 75,
        desc: 'Tu pedido ya está en Honduras. Pagá el saldo y te lo entregamos.',
    },
    shipped_to_costumer: SENT,
    paid_full: SENT,
    completed: {
        label: 'Entregado',
        progress: 100,
        desc: '¡Que la disfrutés! Gracias por comprar con nosotros.',
    },
    cancelled: CANCELLED,
    Cancelled: CANCELLED,
};

/** El recorrido completo, tal como lo ve el cliente antes y después de pedir. */
export const ORDER_STAGES = [
    { name: 'Pedido recibido', progress: 12 },
    { name: 'Anticipo confirmado', progress: 25 },
    { name: 'Encargado', progress: 37 },
    { name: 'En camino a Honduras', progress: 50 },
    { name: 'En Honduras', progress: 62 },
    { name: 'Va hacia vos', progress: 87 },
    { name: 'Entregado', progress: 100 },
] as const;

export interface OrderStage {
    name: string;
    state: 'done' | 'current' | 'pending';
    /** Primera vez que el pedido entró a la etapa; null si se la saltó o aún no llega. */
    date: string | null;
}

/** Cruza el historial con el recorrido: qué pasó, cuándo y qué falta. */
export function buildOrderStages(progress: number, history: { status_id: string; date: string }[]): OrderStage[] {
    const reached = ORDER_STAGES.filter((stage) => stage.progress <= progress).length;
    return ORDER_STAGES.map((stage, index) => {
        const next = ORDER_STAGES[index + 1]?.progress ?? Infinity;
        const entry = history.find(({ status_id }) => {
            const at = CUSTOMER_ORDER_STATUS[status_id]?.progress ?? 0;
            return at >= stage.progress && at < next;
        });
        const isLast = index === ORDER_STAGES.length - 1;
        return {
            name: stage.name,
            state: index >= reached ? 'pending' : index === reached - 1 && !isLast ? 'current' : 'done',
            date: index < reached ? entry?.date ?? null : null,
        };
    });
}

/** Nombre del estado para listas donde no se muestra el recorrido. */
export function customerStatusName(status: string): string {
    return CUSTOMER_ORDER_STATUS[status]?.label ?? 'En proceso';
}
