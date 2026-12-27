/** Pantalla de pago: sin menú, partidos, pie ni botones flotantes que saquen al cliente. */
export const isCheckoutPage = (pathname?: string | null) => pathname === '/checkout';

const WITHOUT_FLOATING_HELP = ['/producto', '/checkout', '/pagar'];

/** Páginas del recorrido de compra: la ayuda va dentro del contenido, no flotando encima. */
export const hidesFloatingHelp = (pathname?: string | null) =>
    WITHOUT_FLOATING_HELP.some((path) => pathname?.startsWith(path));
