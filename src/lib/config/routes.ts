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

/** Páginas del panel a las que se llega desde correos, redirecciones y avisos. */
export const ADMIN_ROUTES = {
    home: '/admin',
    login: '/admin/login',
    /** Segundo paso del ingreso: el código de la app. */
    verify: '/admin/verificar',
    invitation: '/admin/invitacion',
    updatePassword: '/admin/update-password',
    /** Camisas pendientes: por pedir, por llegar y en mano. */
    shirts: '/admin/orders?tab=camisas',
    security: '/admin/settings?tab=security',
    activity: '/admin/settings?tab=activity',
} as const;
