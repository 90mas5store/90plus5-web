/** Cómo se le cuenta al cliente cada estado del pedido (rastreo y Mis pedidos). */
export const CUSTOMER_ORDER_STATUS: Record<string, { label: string; progress: number; desc: string }> = {
    'pending_payment_50': {
        label: '1. Pedido recibido',
        progress: 12,
        desc: 'Todo listo para el pitazo inicial. Esperamos la confirmación de tu anticipo.'
    },
    'deposit_paid': {
        label: '2. Anticipo confirmado',
        progress: 25,
        desc: '¡Golazo del primero! Hemos validado tu anticipo. El equipo entra en calor.'
    },
    'processing': {
        label: '3. Pedido realizado al proveedor',
        progress: 37,
        desc: 'Mandamos tu fichaje a la fábrica. Están confeccionando tu camiseta.'
    },
    'shipped_to_hn': {
        label: '4. Producto en tránsito',
        progress: 50,
        desc: 'Tu producto ya salió al campo y viene volando en avión cruzando el océano.'
    },
    'in_transit': {
        label: '4. Producto en tránsito',
        progress: 50,
        desc: 'Tu producto ya salió al campo y viene volando hacia nosotros.'
    },
    'ready_for_delivery': {
        label: '5. Producto listo para despachar',
        progress: 62,
        desc: 'A punto de terminar el partido. Ya tenemos la camisa en nuestras manos.'
    },
    'pending_second_payment': {
        label: '6. Pendiente segundo pago',
        progress: 75,
        desc: '¡Tiempo extra! Ayudanos a cancelar tu saldo pendiente para que tu pedido corra hacia vos.'
    },
    'shipped_to_costumer': {
        label: '7. Producto enviado al cliente',
        progress: 87,
        desc: 'Contragolpe letal. Tu paquete va en ruta directo a entregarte.'
    },
    'paid_full': {
        label: '7. Producto enviado al cliente',
        progress: 87,
        desc: 'Contragolpe letal. Tu paquete va en ruta directo a entregarte.'
    },
    'completed': {
        label: '8. Producto recibido por el cliente',
        progress: 100,
        desc: 'El pitazo final. ¡Gracias por fichar con nosotros para esta temporada!'
    },
    'cancelled': {
        label: 'Cancelado',
        progress: 0,
        desc: 'Tarjeta roja directa. Este fichaje se suspendió.'
    },
    'Cancelled': {
        label: 'Cancelado',
        progress: 0,
        desc: 'Tarjeta Roja. Este pedido ha sido cancelado.'
    },
};

/** "Producto en tránsito": sin el número de etapa, para listas donde no hay línea de tiempo. */
export function customerStatusName(status: string): string {
    return (CUSTOMER_ORDER_STATUS[status]?.label ?? 'En proceso').replace(/^\d+\.\s*/, '');
}
