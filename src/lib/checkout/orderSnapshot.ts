import type { CartItem } from '@/context/CartContext';

/**
 * Lo que muestra la confirmación del pedido. Se guarda en la pestaña (sessionStorage):
 * el carrito ya se vació y los datos del cliente no deben viajar en la URL.
 */
export interface OrderSnapshot {
    /** UUID del pedido. */
    orderId: string;
    /** Código corto que ve el cliente. */
    orderNumber: string;
    items: CartItem[];
    total: number;
    /** Monto a pagar hoy (o ya pagado con tarjeta). */
    deposit: number;
    shipping: number;
    discount: number;
    customerName: string;
    paymentMethod: string;
    paymentMethodName: string;
    destination: string;
    /** La tarjeta ya fue cobrada dentro del checkout. */
    isPaid: boolean;
}

const STORAGE_KEY = 'checkout_order';

export function saveOrderSnapshot(snapshot: OrderSnapshot): void {
    try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
        // Almacenamiento bloqueado: la confirmación muestra el número y los enlaces del pedido
    }
}

/** Texto guardado, sin interpretar: es estable para `useClientValue`. */
export function readOrderSnapshot(): string | null {
    try {
        return sessionStorage.getItem(STORAGE_KEY);
    } catch {
        return null;
    }
}

/** Solo devuelve el resumen si pertenece al pedido de la URL. */
export function parseOrderSnapshot(raw: string | null, orderCode: string | null): OrderSnapshot | null {
    if (!raw || !orderCode) return null;
    try {
        const snapshot = JSON.parse(raw) as OrderSnapshot;
        const code = orderCode.toLowerCase();
        const matches = [snapshot.orderNumber, snapshot.orderId].some((id) => id?.toLowerCase() === code);
        return matches && Array.isArray(snapshot.items) ? snapshot : null;
    } catch {
        return null;
    }
}
