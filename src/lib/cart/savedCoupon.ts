import { subscribeToWindowEvents } from '@/hooks/useClientValue';

/** Cupón que el cliente eligió en la ficha: se aplica solo cuando llega al pago. */
const STORAGE_KEY = '90plus5_coupon';
const CHANGED_EVENT = '90plus5:coupon';

export function readSavedCoupon(): string {
    try {
        return sessionStorage.getItem(STORAGE_KEY) ?? '';
    } catch {
        return '';
    }
}

export function saveCoupon(code: string | null) {
    try {
        if (code) sessionStorage.setItem(STORAGE_KEY, code);
        else sessionStorage.removeItem(STORAGE_KEY);
    } catch {
        // Sin almacenamiento, el cliente todavía puede escribir el código al pagar
    }
    window.dispatchEvent(new Event(CHANGED_EVENT));
}

export const subscribeToSavedCoupon = subscribeToWindowEvents(CHANGED_EVENT);
