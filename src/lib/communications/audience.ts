import { getStatusLabel, normalizeOrderStatus } from '@/lib/config/orderStatus';
import { countOf } from '@/lib/utils';
import { ACTIVE_ORDER_STATUSES, type AudienceCustomerRow, type AudienceOrderRow, type CampaignType, type CommunicationRecipientInput } from './types';

/** Alguien a quien se le puede escribir, venga de un pedido o de la lista de clientes. */
export interface Candidate {
    recipient: CommunicationRecipientInput;
    details: string[];
    /** No quiere promociones. */
    unsubscribed: boolean;
}

export interface AudienceFilter<T> {
    key: string;
    label: string;
    matches: (row: T) => boolean;
}

const isActive = ({ status }: AudienceOrderRow) => (ACTIVE_ORDER_STATUSES as readonly string[]).includes(status);
const isWaiting = (weeks: number) => (order: AudienceOrderRow) => isActive(order) && order.weeksElapsed >= weeks;
const isIn = (...statuses: string[]) => ({ status }: AudienceOrderRow) => statuses.includes(normalizeOrderStatus(status)) || statuses.includes(status.toLowerCase());

export const ORDER_FILTERS: AudienceFilter<AudienceOrderRow>[] = [
    { key: 'active', label: 'Sin entregar', matches: isActive },
    { key: 'delayed_3w', label: 'Más de 3 semanas', matches: isWaiting(3) },
    { key: 'delayed_5w', label: 'Más de 5 semanas', matches: isWaiting(5) },
    { key: 'deposit_paid', label: 'Con anticipo', matches: isIn('deposit_paid', 'payment_verified') },
    { key: 'processing', label: 'En proveedor', matches: isIn('processing') },
    { key: 'in_transit', label: 'En camino a Honduras', matches: isIn('in_transit', 'shipped_to_hn', 'in_customs') },
    { key: 'all', label: 'Todos', matches: () => true },
];

const bought = (min: number, max = Infinity) => ({ totalJerseys }: AudienceCustomerRow) => totalJerseys >= min && totalJerseys <= max;

export const CUSTOMER_FILTERS: AudienceFilter<AudienceCustomerRow>[] = [
    { key: 'all', label: 'Todos', matches: () => true },
    { key: 'five', label: '5 camisas o más', matches: bought(5) },
    { key: 'three', label: '3 o 4 camisas', matches: bought(3, 4) },
    { key: 'first', label: '1 o 2 camisas', matches: bought(0, 2) },
];

export const orderNumber = (id: string) => `#${id.slice(0, 8).toUpperCase()}`;
const waited = (weeks: number) => (weeks === 0 ? 'de esta semana' : `hace ${countOf(weeks, 'semana')}`);

export const orderCandidate = (order: AudienceOrderRow): Candidate => ({
    recipient: { email: order.customerEmail, name: order.customerName, orderId: order.id },
    details: [orderNumber(order.id), getStatusLabel(order.status), waited(order.weeksElapsed), order.itemsSummary, order.customerEmail],
    unsubscribed: order.isUnsubscribed,
});

export const customerCandidate = (customer: AudienceCustomerRow): Candidate => ({
    recipient: { email: customer.email, name: customer.name, orderId: null },
    details: [countOf(customer.totalJerseys, 'camisa'), countOf(customer.totalOrders, 'pedido'), customer.email],
    unsubscribed: customer.isUnsubscribed,
});

const cleanEmail = (email: string) => email.trim().toLowerCase();

/** Un aviso se manda por pedido; quien tiene dos pedidos puede recibir dos. */
export const recipientKey = ({ email, orderId }: CommunicationRecipientInput) => `${cleanEmail(email)}::${orderId ?? ''}`;

/** Suma sin repetir a los que ya estaban. */
export function addRecipients(current: CommunicationRecipientInput[], added: CommunicationRecipientInput[]): CommunicationRecipientInput[] {
    const all = new Map(current.map((recipient) => [recipientKey(recipient), recipient]));
    for (const recipient of added) {
        const key = recipientKey(recipient);
        if (!all.has(key)) all.set(key, { email: cleanEmail(recipient.email), name: recipient.name.trim() || 'Cliente', orderId: recipient.orderId ?? null });
    }
    return Array.from(all.values());
}

/** A quién le llega de verdad: una promoción va una sola vez por persona y no lleva pedido. */
export function recipientsToSend(selected: CommunicationRecipientInput[], type: CampaignType): CommunicationRecipientInput[] {
    if (type === 'transactional') return selected;
    return addRecipients([], selected.map((recipient) => ({ ...recipient, orderId: null })));
}

const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

/** Correos pegados, uno por línea o separados por comas. Acepta «Nombre <correo>». */
export function parseEmails(text: string): { recipients: CommunicationRecipientInput[]; invalid: string[] } {
    const recipients: CommunicationRecipientInput[] = [];
    const invalid: string[] = [];
    for (const entry of text.split(/[\n,;]+/).map((part) => part.trim()).filter(Boolean)) {
        const named = entry.match(/^(.+?)\s*<([^>]+)>$/);
        const email = cleanEmail(named ? named[2] : entry);
        if (EMAIL.test(email)) recipients.push({ email, name: named ? named[1].trim() : 'Cliente', orderId: null });
        else invalid.push(entry);
    }
    return { recipients, invalid };
}
