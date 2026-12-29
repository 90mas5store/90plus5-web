import { formatVersionLabel, isStandardVersion } from '@/lib/products/versionLabel';
import { normalizeOrderStatus, withLegacyStatuses, type OrderStatus } from '@/lib/config/orderStatus';

/** Dónde está una camisa vendida que todavía no sale hacia el cliente. */
export type ShirtPlace = 'pedir' | 'llegar' | 'mano';

export const SHIRT_PLACES: { id: ShirtPlace; label: string; empty: string }[] = [
    { id: 'pedir', label: 'Por pedir', empty: 'No hay camisas por pedir a fábrica.' },
    { id: 'llegar', label: 'Por llegar', empty: 'No esperás ninguna camisa.' },
    { id: 'mano', label: 'En mano', empty: 'No tenés camisas pendientes de entregar.' },
];

const TO_ORDER: OrderStatus[] = ['deposit_paid'];
const COMING: OrderStatus[] = ['processing', 'in_transit'];
const IN_HAND: OrderStatus[] = ['ready_for_delivery', 'pending_second_payment'];

export const PENDING_SHIRT_STATUSES = withLegacyStatuses([...TO_ORDER, ...COMING, ...IN_HAND]);

/** El pedido todavía espera que lleguen sus camisas. */
export const isWaitingShirts = (status: string) => withLegacyStatuses([...TO_ORDER, ...COMING]).includes(status);

type One<T> = T | T[] | null | undefined;
const one = <T,>(value: One<T>): T | null => (Array.isArray(value) ? value[0] : value) ?? null;

export interface PendingOrderRow {
    id: string;
    status: string;
    created_at: string;
    customer_name: string | null;
    total_amount: number | null;
    payments: { amount: number | null; status: string | null }[] | null;
    order_items: {
        id: string;
        quantity: number;
        received_quantity: number | null;
        item_label: string | null;
        personalization_type: string | null;
        custom_name: string | null;
        custom_number: string | number | null;
        products: One<{ id: string; name: string | null; season: string | null; image_url: string | null; teams: One<{ name: string | null }> }>;
        product_variants: One<{ version: string | null }>;
        sizes: One<{ label: string | null; sort_order: number | null }>;
        patches: One<{ name: string | null }>;
        players: One<{ name: string | null; number: string | number | null }>;
    }[] | null;
}

/** Una camisa física. Un renglón con cantidad 2 son dos. */
export interface PendingShirt {
    key: string;
    itemId: string;
    /** Unidades del mismo renglón que ya llegaron. */
    itemReceived: number;
    place: ShirtPlace;
    /** Se puede deshacer su llegada: el pedido todavía espera otras. */
    waitingOthers: boolean;
    orderId: string;
    orderRef: string;
    customer: string;
    createdAt: string;
    days: number;
    balance: number;
    team: string;
    model: string;
    season: string;
    version: string;
    size: string;
    sizeOrder: number;
    patch: string;
    printName: string;
    printNumber: string;
    image: string | null;
    /** Null en las ventas escritas a mano, que no salen del catálogo. */
    productId: string | null;
    modelKey: string;
}

const VERIFIED = ['verified', 'succeeded', 'completed'];
const DAY = 86_400_000;

export function buildPendingShirts(orders: PendingOrderRow[], now: Date = new Date()): PendingShirt[] {
    return orders.flatMap((order) => {
        const status = normalizeOrderStatus(order.status) as OrderStatus;
        const inHand = IN_HAND.includes(status);
        const paid = (order.payments ?? []).filter((p) => VERIFIED.includes(p.status ?? '')).reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

        return (order.order_items ?? []).flatMap((item) => {
            const product = one(item.products);
            const player = one(item.players);
            const size = one(item.sizes);
            const version = one(item.product_variants)?.version ?? '';
            const received = Math.min(item.received_quantity ?? 0, item.quantity);
            const isPlayer = item.personalization_type === 'player';
            const isCustom = item.personalization_type === 'custom';

            return Array.from({ length: item.quantity }, (_, unit): PendingShirt => {
                const arrived = inHand || unit < received;
                return {
                    key: `${item.id}:${unit}`,
                    itemId: item.id,
                    itemReceived: received,
                    place: arrived ? 'mano' : TO_ORDER.includes(status) ? 'pedir' : 'llegar',
                    waitingOthers: arrived && !inHand,
                    orderId: order.id,
                    orderRef: order.id.slice(0, 8).toUpperCase(),
                    customer: order.customer_name?.trim() || 'Sin nombre',
                    createdAt: order.created_at,
                    days: Math.max(0, Math.floor((now.getTime() - new Date(order.created_at).getTime()) / DAY)),
                    balance: Math.max(0, (Number(order.total_amount) || 0) - paid),
                    team: one(product?.teams)?.name ?? '',
                    model: product?.name || item.item_label || 'Producto sin nombre',
                    season: product?.season ?? '',
                    version: isStandardVersion(version) ? '' : formatVersionLabel(version),
                    size: size?.label ?? '',
                    sizeOrder: size?.sort_order ?? 99,
                    patch: one(item.patches)?.name ?? '',
                    printName: (isPlayer ? player?.name : isCustom ? item.custom_name : null) ?? '',
                    printNumber: String((isPlayer ? player?.number : isCustom ? item.custom_number : null) ?? ''),
                    image: product?.image_url ?? null,
                    productId: product?.id ?? null,
                    modelKey: `${product?.id ?? item.item_label ?? item.id}|${version}`,
                };
            });
        });
    });
}

export interface ShirtGroup {
    key: string;
    shirts: PendingShirt[];
}

function groupBy(shirts: PendingShirt[], key: (s: PendingShirt) => string): ShirtGroup[] {
    const groups = new Map<string, PendingShirt[]>();
    for (const shirt of shirts) groups.set(key(shirt), [...(groups.get(key(shirt)) ?? []), shirt]);
    return [...groups].map(([k, list]) => ({ key: k, shirts: list }));
}

/** Para pedir y recibir: por equipo y modelo, y adentro por talla. */
export function groupByModel(shirts: PendingShirt[]): ShirtGroup[] {
    return groupBy(shirts, (s) => s.modelKey)
        .map((g) => ({ ...g, shirts: [...g.shirts].sort((a, b) => a.sizeOrder - b.sizeOrder || b.days - a.days) }))
        .sort((a, b) => `${a.shirts[0].team} ${a.shirts[0].model}`.localeCompare(`${b.shirts[0].team} ${b.shirts[0].model}`, 'es'));
}

/** Para entregar: por pedido. Primero los que ya se pueden entregar, y de esos los más antiguos. */
export function groupByOrder(shirts: PendingShirt[]): ShirtGroup[] {
    return groupBy(shirts, (s) => s.orderId).sort(
        (a, b) => Number(a.shirts[0].waitingOthers) - Number(b.shirts[0].waitingOthers) || b.shirts[0].days - a.shirts[0].days
    );
}

export function searchShirts(shirts: PendingShirt[], term: string): PendingShirt[] {
    const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const words = plain(term).replace('#', '').split(/\s+/).filter(Boolean);
    if (words.length === 0) return shirts;
    return shirts.filter((s) => {
        const text = plain([s.team, s.model, s.version, s.size, s.patch, s.printName, s.printNumber, s.customer, s.orderRef].join(' '));
        return words.every((word) => text.includes(word));
    });
}

/** Total recibido por renglón después de marcar las camisas elegidas. */
export function receivedTotals(selected: PendingShirt[]): { id: string; received: number }[] {
    return groupBy(selected, (s) => s.itemId).map(({ key, shirts }) => ({ id: key, received: shirts[0].itemReceived + shirts.length }));
}

/** Qué pasa con los pedidos si llegan las elegidas: cuáles se completan y cuáles siguen esperando. */
export function previewArrival(all: PendingShirt[], selected: PendingShirt[]) {
    const chosen = new Set(selected.map((s) => s.key));
    const orders = groupBy(all.filter((s) => selected.some((x) => x.orderId === s.orderId)), (s) => s.orderId);
    const complete = orders.filter((o) => o.shirts.every((s) => s.place === 'mano' || chosen.has(s.key)));
    return { complete: complete.map((o) => o.shirts[0].customer), waiting: orders.length - complete.length };
}
