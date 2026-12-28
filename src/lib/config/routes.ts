/** Páginas de información y servicio. Única fuente para menú, pie, políticas, correos, sitemap y redirecciones. */
export const INFO_ROUTES = {
    help: '/ayuda',
    contact: '/contacto',
    tracking: '/rastreo',
    orders: '/mis-pedidos',
    confirmAlert: '/avisos/confirmar',
    restoreCart: '/carrito/recuperar',
    unsubscribe: '/desuscribir',
    shipping: '/legal/envios',
    exchanges: '/legal/envios#cambios',
    defects: '/legal/envios#defectos',
    terms: '/legal/terminos',
    privacy: '/legal/privacidad',
    measurement: '/legal/privacidad#medicion',
} as const;
