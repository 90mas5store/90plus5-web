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

/** Ficha del producto en la tienda. */
export const productPath = (slug: string) => `/producto/${slug}`;

/** Páginas del panel a las que se llega desde correos, redirecciones y avisos. */
export const ADMIN_ROUTES = {
    home: '/admin',
    login: '/admin/login',
    /** Segundo paso del ingreso: el código de la app. */
    verify: '/admin/verificar',
    invitation: '/admin/invitacion',
    updatePassword: '/admin/update-password',
    orders: '/admin/orders',
    products: '/admin/productos',
    newProduct: '/admin/productos/nuevo',
    storefront: '/admin/escaparate',
    catalog: '/admin/catalogo',
    accounting: '/admin/contabilidad',
    payments: '/admin/settings/bancos',
    discounts: '/admin/descuentos',
    communications: '/admin/comunicaciones',
    settings: '/admin/settings',
    /** Camisas pendientes: por pedir, por llegar y en mano. */
    shirts: '/admin/orders?tab=camisas',
    customers: '/admin/orders?tab=clientes',
    analytics: '/admin/orders?tab=analiticas',
    security: '/admin/settings?tab=security',
    activity: '/admin/settings?tab=activity',
} as const;

export const editProductPath = (id: string) => `${ADMIN_ROUTES.products}/editar/${id}`;
export const orderPath = (id: string) => `${ADMIN_ROUTES.orders}/${id}`;
/** Escribirle un correo a quien hizo el pedido. */
export const emailOrderPath = (id: string) => `${ADMIN_ROUTES.communications}?${new URLSearchParams({ orderId: id })}`;
/** Producto nuevo con los datos de otro, para agregarle un color. */
export const newColorPath = (id: string) => `${ADMIN_ROUTES.newProduct}?${new URLSearchParams({ cloneColorFrom: id })}`;
