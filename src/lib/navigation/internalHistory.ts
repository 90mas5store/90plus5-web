/** Páginas de la tienda abiertas en esta visita (se reinicia al recargar). */
let currentPath: string | null = null;
let hasPrevious = false;
/** Dirección a la que se llegó con Atrás/Adelante, hasta que la página la atiende. */
let returnedTo: string | null = null;

export function registerPath(pathname: string): void {
    if (currentPath !== null && currentPath !== pathname) hasPrevious = true;
    currentPath = pathname;
    // Ya se fue de la página a la que había vuelto: si entra otra vez por un enlace, empieza de cero
    if (returnedTo !== null && returnedTo.split('?')[0] !== pathname) returnedTo = null;
}

/** ¿"Volver" regresa a la tienda? Falso si el cliente llegó directo desde Google o Instagram. */
export const hasInternalHistory = () => hasPrevious;

export const currentHref = () => window.location.pathname + window.location.search;

/** Marca de la entrada del historial que agrega una ventana a pantalla completa. */
const OVERLAY_KEY = '90plus5_overlay';
/** Qué cerrar si el cliente toca Atrás con una ventana a pantalla completa abierta. */
let closeOverlay: (() => void) | null = null;

/** Atrás cierra la ventana en vez de cambiar la página de abajo. Devuelve cómo soltarla al cerrarla de otra forma. */
export function openOverlay(onBack: () => void): () => void {
    closeOverlay = onBack;
    window.history.pushState({ [OVERLAY_KEY]: true }, '');
    return () => {
        if (closeOverlay !== onBack) return;
        closeOverlay = null;
        if (window.history.state?.[OVERLAY_KEY]) {
            ignoreNextPop = true;
            window.history.back();
        }
    };
}

/** Antes de navegar desde la ventana: true si la página nueva debe ocupar su entrada (replace, no push). */
export function leaveOverlay(): boolean {
    const wasOpen = closeOverlay !== null;
    closeOverlay = null;
    return wasOpen;
}

/** El regreso que provoca la propia tienda al cerrar una ventana no es el cliente volviendo. */
let ignoreNextPop = false;

/** Escucha Atrás/Adelante. En captura: Next puede dibujar la página apenas termina su propio aviso. */
export function trackReturns(): () => void {
    const onPopState = () => {
        if (ignoreNextPop) {
            ignoreNextPop = false;
            return;
        }
        if (closeOverlay) {
            const close = closeOverlay;
            closeOverlay = null;
            close();
            return;
        }
        returnedTo = currentHref();
    };
    window.addEventListener('popstate', onPopState, true);
    return () => window.removeEventListener('popstate', onPopState, true);
}

/** ¿Se llegó a esta página con Atrás/Adelante, y no por un enlace? */
export const isReturning = () => returnedTo !== null && returnedTo === currentHref();

export function finishReturn(): void {
    returnedTo = null;
}
