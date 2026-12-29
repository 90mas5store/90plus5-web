import { PHOTO_LOG } from './productPhoto';

/** Acciones que quedan en el Registro de Actividad (tabla `admin_logs`) y cómo se muestran. */
export const ADMIN_LOG = {
    bankCreated: 'CREATE_BANK_ACCOUNT',
    bankUpdated: 'UPDATE_BANK_ACCOUNT',
    bankDeleted: 'DELETE_BANK_ACCOUNT',
    methodCreated: 'CREATE_PAYMENT_METHOD',
    methodUpdated: 'UPDATE_PAYMENT_METHOD',
    methodDeleted: 'DELETE_PAYMENT_METHOD',
    orderArchived: 'ARCHIVE_ORDER',
    orderRestored: 'RESTORE_ORDER',
    shirtsReceived: 'RECEIVE_SHIRTS',
    shirtsUndone: 'UNDO_RECEIVED_SHIRTS',
    bannerCreated: 'CREATE_SPECIAL_BANNER',
    bannerUpdated: 'UPDATE_SPECIAL_BANNER',
    bannerDeleted: 'DELETE_SPECIAL_BANNER',
    photoUpdated: PHOTO_LOG.updated,
    photoRetouched: PHOTO_LOG.retouched,
    photoRestored: PHOTO_LOG.restored,
    productCreated: 'CREATE_PRODUCT',
    productUpdated: 'UPDATE_PRODUCT',
    productShown: 'SHOW_PRODUCT',
    productHidden: 'HIDE_PRODUCT',
    productTrashed: 'TRASH_PRODUCT',
    productRestored: 'RESTORE_PRODUCT',
    productDeleted: 'DELETE_PRODUCT',
    discountCreated: 'CREATE_DISCOUNT',
    discountUpdated: 'UPDATE_DISCOUNT',
    discountDeleted: 'DELETE_DISCOUNT',
    orderPriceChanged: 'UPDATE_ORDER_PRICE',
    orderShippingChanged: 'UPDATE_ORDER_SHIPPING',
    expenseCreated: 'CREATE_EXPENSE',
    expenseUpdated: 'UPDATE_EXPENSE',
    expenseDeleted: 'DELETE_EXPENSE',
    deliveryCostChanged: 'UPDATE_DELIVERY_COST',
} as const;

export type AdminLogAction = (typeof ADMIN_LOG)[keyof typeof ADMIN_LOG];

export const ADMIN_LOG_LABELS: Record<AdminLogAction, string> = {
    CREATE_BANK_ACCOUNT: 'Cuenta bancaria agregada',
    UPDATE_BANK_ACCOUNT: 'Cuenta bancaria cambiada',
    DELETE_BANK_ACCOUNT: 'Cuenta bancaria eliminada',
    CREATE_PAYMENT_METHOD: 'Método de pago agregado',
    UPDATE_PAYMENT_METHOD: 'Método de pago cambiado',
    DELETE_PAYMENT_METHOD: 'Método de pago eliminado',
    ARCHIVE_ORDER: 'Pedido archivado',
    RESTORE_ORDER: 'Pedido restaurado',
    RECEIVE_SHIRTS: 'Llegada de camisas marcada',
    UNDO_RECEIVED_SHIRTS: 'Llegada de camisas deshecha',
    CREATE_SPECIAL_BANNER: 'Banner creado',
    UPDATE_SPECIAL_BANNER: 'Banner cambiado',
    DELETE_SPECIAL_BANNER: 'Banner eliminado',
    UPDATE_PRODUCT_PHOTO: 'Foto cambiada',
    RETOUCH_PRODUCT_PHOTO: 'Foto retocada',
    RESTORE_PRODUCT_PHOTO: 'Foto restaurada',
    CREATE_PRODUCT: 'Producto creado',
    UPDATE_PRODUCT: 'Producto cambiado',
    SHOW_PRODUCT: 'Producto visible en la tienda',
    HIDE_PRODUCT: 'Producto oculto',
    TRASH_PRODUCT: 'Producto enviado a la papelera',
    RESTORE_PRODUCT: 'Producto restaurado',
    DELETE_PRODUCT: 'Producto borrado para siempre',
    CREATE_DISCOUNT: 'Descuento creado',
    UPDATE_DISCOUNT: 'Descuento cambiado',
    DELETE_DISCOUNT: 'Descuento borrado',
    UPDATE_ORDER_PRICE: 'Precio de un pedido cambiado',
    UPDATE_ORDER_SHIPPING: 'Envío de un pedido cambiado',
    CREATE_EXPENSE: 'Gasto anotado',
    UPDATE_EXPENSE: 'Gasto corregido',
    DELETE_EXPENSE: 'Gasto borrado',
    UPDATE_DELIVERY_COST: 'Costo de entrega cambiado',
};

/** Cómo se dice cuando la misma acción se repite: «12 fotos cambiadas». */
export const ADMIN_LOG_PLURALS: Partial<Record<AdminLogAction, string>> = {
    UPDATE_PRODUCT_PHOTO: 'fotos cambiadas',
    RETOUCH_PRODUCT_PHOTO: 'fotos retocadas',
    RESTORE_PRODUCT_PHOTO: 'fotos restauradas',
    CREATE_PRODUCT: 'productos creados',
    UPDATE_PRODUCT: 'cambios a productos',
    SHOW_PRODUCT: 'productos visibles en la tienda',
    HIDE_PRODUCT: 'productos ocultos',
    RESTORE_PRODUCT: 'productos restaurados',
    CREATE_EXPENSE: 'gastos anotados',
    ARCHIVE_ORDER: 'pedidos archivados',
    RESTORE_ORDER: 'pedidos restaurados',
    UPDATE_SPECIAL_BANNER: 'cambios a banners',
};

/** Filtros del registro: de qué parte de la tienda es cada acción. */
export const ADMIN_LOG_AREAS = [
    {
        value: 'productos',
        label: 'Productos',
        actions: ['CREATE_PRODUCT', 'UPDATE_PRODUCT', 'SHOW_PRODUCT', 'HIDE_PRODUCT', 'TRASH_PRODUCT', 'RESTORE_PRODUCT', 'DELETE_PRODUCT'],
    },
    { value: 'fotos', label: 'Fotos', actions: ['UPDATE_PRODUCT_PHOTO', 'RETOUCH_PRODUCT_PHOTO', 'RESTORE_PRODUCT_PHOTO'] },
    {
        value: 'pedidos',
        label: 'Pedidos',
        actions: ['ARCHIVE_ORDER', 'RESTORE_ORDER', 'RECEIVE_SHIRTS', 'UNDO_RECEIVED_SHIRTS', 'UPDATE_ORDER_PRICE', 'UPDATE_ORDER_SHIPPING'],
    },
    { value: 'descuentos', label: 'Descuentos', actions: ['CREATE_DISCOUNT', 'UPDATE_DISCOUNT', 'DELETE_DISCOUNT'] },
    {
        value: 'dinero',
        label: 'Cuentas y gastos',
        actions: [
            'CREATE_BANK_ACCOUNT', 'UPDATE_BANK_ACCOUNT', 'DELETE_BANK_ACCOUNT',
            'CREATE_PAYMENT_METHOD', 'UPDATE_PAYMENT_METHOD', 'DELETE_PAYMENT_METHOD',
            'CREATE_EXPENSE', 'UPDATE_EXPENSE', 'DELETE_EXPENSE', 'UPDATE_DELIVERY_COST',
        ],
    },
    { value: 'portada', label: 'Portada', actions: ['CREATE_SPECIAL_BANNER', 'UPDATE_SPECIAL_BANNER', 'DELETE_SPECIAL_BANNER'] },
] as const satisfies readonly { value: string; label: string; actions: readonly AdminLogAction[] }[];

/** Las únicas acciones que el navegador puede pedir registrar; el resto las escribe el servidor al hacerlas. */
export const CLIENT_LOG_ACTIONS = [ADMIN_LOG.bannerCreated, ADMIN_LOG.bannerUpdated, ADMIN_LOG.bannerDeleted] as const;
export type ClientLogAction = (typeof CLIENT_LOG_ACTIONS)[number];
