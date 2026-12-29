import { normalizeOrderStatus } from '@/lib/config/orderStatus';
import { SITE_CONFIG, SITE_URL } from '@/lib/config/site';
import { getWhatsappLink } from '@/lib/whatsapp';

export const orderRef = (id: string) => id.slice(0, 8).toUpperCase();

interface OrderContact {
    id: string;
    customer_name?: string | null;
    customer_phone?: string | null;
    status: string;
    /** Saldo por cobrar. Sin él, el mensaje no habla de montos. */
    remainingBalance?: number;
}

function messageFor({ id, status, remainingBalance }: OrderContact): string {
    const ref = `#${orderRef(id)}`;
    const payUrl = `${SITE_URL}/pagar/${id}`;
    const owes = remainingBalance === undefined ? null : remainingBalance > 0.01;
    const amount = `L ${(remainingBalance ?? 0).toLocaleString('es-HN')}`;

    switch (normalizeOrderStatus(status)) {
        case 'pending_payment_50':
            return `Recibimos tu pedido ${ref} en ${SITE_CONFIG.name}. Podés pagar el anticipo con tarjeta, o ver nuestras cuentas y subir tu comprobante aquí: ${payUrl}`;
        case 'deposit_paid':
        case 'processing':
            return `Tu pedido ${ref} de ${SITE_CONFIG.name} está confirmado y ya lo estamos gestionando. Te avisamos en cuanto llegue a Honduras.`;
        case 'in_transit':
            if (owes === null) return `Tu pedido ${ref} de ${SITE_CONFIG.name} ya viene en camino.`;
            return owes
                ? `Tu pedido ${ref} de ${SITE_CONFIG.name} ya viene en camino. Si querés adelantar tu saldo de ${amount}, podés pagarlo con tarjeta o transferencia aquí: ${payUrl}`
                : `Tu pedido ${ref} de ${SITE_CONFIG.name} ya viene en camino y está pagado por completo. Cuando llegue, sale directo hacia vos.`;
        case 'ready_for_delivery':
        case 'pending_second_payment':
            if (owes === null) return `¡Tu pedido ${ref} ya llegó! Aquí podés ver si te queda saldo y pagarlo: ${payUrl}`;
            return owes
                ? `¡Tu pedido ${ref} ya llegó y está listo para enviarse! Solo falta el saldo de ${amount}. Podés pagarlo con tarjeta o transferencia aquí: ${payUrl}`
                : `¡Tu pedido ${ref} ya llegó! Está pagado por completo y lo estamos preparando para enviártelo.`;
        case 'shipped_to_costumer':
            return `Tu pedido ${ref} de ${SITE_CONFIG.name} ya salió hacia tu dirección.`;
        default:
            return `Te escribimos de ${SITE_CONFIG.name} por tu pedido ${ref}.`;
    }
}

const greet = (name?: string | null) => `¡Hola${name?.trim() ? ` ${name.trim().split(/\s+/)[0]}` : ''}!`;

/** Chat con el cliente y un mensaje según el estado de su pedido. `null` si no dejó teléfono. */
export function orderWhatsAppUrl(order: OrderContact): string | null {
    if (!order.customer_phone?.replace(/\D/g, '')) return null;
    return getWhatsappLink({ phone: order.customer_phone, message: `${greet(order.customer_name)} ${messageFor(order)}` });
}

export function customerWhatsAppUrl({ name, phone }: { name?: string | null; phone?: string | null }): string | null {
    if (!phone?.replace(/\D/g, '')) return null;
    return getWhatsappLink({ phone, message: `${greet(name)} Te escribimos de ${SITE_CONFIG.name}.` });
}
