/** Páginas de la tienda abiertas en esta visita (se reinicia al recargar). */
let currentPath: string | null = null;
let hasPrevious = false;

export function registerPath(pathname: string): void {
    if (currentPath !== null && currentPath !== pathname) hasPrevious = true;
    currentPath = pathname;
}

/** ¿"Volver" regresa a la tienda? Falso si el cliente llegó directo desde Google o Instagram. */
export const hasInternalHistory = () => hasPrevious;
