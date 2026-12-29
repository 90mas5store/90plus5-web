import { revalidatePath } from 'next/cache';
import { PRODUCTION_URL, SITE_URL } from '@/lib/config/site';
import { createRefreshSignature } from './refreshSignature';

/** Cuánto se espera a la tienda publicada antes de seguir: guardar no puede quedar colgado. */
const NOTIFY_TIMEOUT_MS = 5000;

export const REFRESH_HEADER = 'x-refresh-signature';

/** Descarta las páginas guardadas de este servidor. Una prenda sale en la portada, el catálogo, su liga, su equipo… */
export function refreshPages() {
    revalidatePath('/', 'layout');
}

/**
 * La base de datos es la misma en todas partes, así que un cambio hecho desde otra copia del admin
 * (por ejemplo, en la computadora) también tiene que avisarle a la tienda publicada.
 */
async function notifyPublishedStore() {
    const signature = SITE_URL === PRODUCTION_URL ? null : createRefreshSignature();
    if (!signature) return;
    try {
        const response = await fetch(`${PRODUCTION_URL}/api/revalidate`, {
            method: 'POST',
            headers: { [REFRESH_HEADER]: signature },
            cache: 'no-store',
            signal: AbortSignal.timeout(NOTIFY_TIMEOUT_MS),
        });
        if (!response.ok) console.warn('[refreshStore] La tienda publicada respondió', response.status);
    } catch (error) {
        console.warn('[refreshStore] No se pudo avisar a la tienda publicada:', error);
    }
}

/** Lo que se llama después de guardar cualquier cosa que el cliente ve. */
export async function refreshStore() {
    refreshPages();
    await notifyPublishedStore();
}
