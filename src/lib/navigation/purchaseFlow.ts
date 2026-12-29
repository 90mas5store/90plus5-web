/** Pantalla de pago: sin menú, partidos, pie ni botones flotantes que saquen al cliente. */
export const isCheckoutPage = (pathname?: string | null) => pathname === '/checkout';

const WITHOUT_FLOATING_HELP = ['/producto', '/coleccion', '/checkout', '/pagar'];

/** Páginas que ya traen la ayuda en su contenido: no flota encima de precios ni botones. */
export const hidesFloatingHelp = (pathname?: string | null) =>
    WITHOUT_FLOATING_HELP.some((path) => pathname?.startsWith(path));
