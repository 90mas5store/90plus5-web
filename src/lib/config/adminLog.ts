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
    UPDATE_PRODUCT_PHOTO: 'Foto de producto cambiada',
    RETOUCH_PRODUCT_PHOTO: 'Foto de producto retocada',
    RESTORE_PRODUCT_PHOTO: 'Foto de producto restaurada',
};

/** Las únicas acciones que el navegador puede pedir registrar; el resto las escribe el servidor al hacerlas. */
export const CLIENT_LOG_ACTIONS = [ADMIN_LOG.bannerCreated, ADMIN_LOG.bannerUpdated, ADMIN_LOG.bannerDeleted] as const;
export type ClientLogAction = (typeof CLIENT_LOG_ACTIONS)[number];
