/**
 * Nombre del cliente para la pantalla de confirmación tras volver de una pasarela externa.
 * Se guarda en la pestaña (sessionStorage) para no exponerlo en la URL de retorno.
 */
const STORAGE_KEY = 'checkout_customer_name';

export function rememberCheckoutCustomerName(name: string): void {
    try {
        sessionStorage.setItem(STORAGE_KEY, name.trim());
    } catch {
        // Almacenamiento bloqueado: la confirmación se muestra sin nombre
    }
}

export function readCheckoutCustomerName(): string | null {
    try {
        return sessionStorage.getItem(STORAGE_KEY) || null;
    } catch {
        return null;
    }
}
