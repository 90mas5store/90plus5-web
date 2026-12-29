/** Fotos de producto: tamaño final igual para todas y servicio que les quita el fondo. */

/**
 * Lienzo final. Es 4:5, como las tarjetas del catálogo. La prenda ocupa como máximo
 * estas proporciones, para que la ficha (que recorta un poco arriba y abajo) no la corte.
 */
export const PHOTO_FRAME = { width: 1600, height: 2000, maxWidthRatio: 0.86, maxHeightRatio: 0.78 } as const;

export const CUTOUT_API_ROUTE = '/api/admin/images/cutout';
/** Parámetro para recortar solo gratis (nunca con la IA de pago) y respuesta cuando el fondo no lo permite. */
export const CUTOUT_FREE_PARAM = 'free';
export const CUTOUT_NOT_PLAIN_STATUS = 422;

/** Cambio de las fotos existentes, con la foto anterior guardada en admin_logs para poder deshacer. */
export const PHOTOS_API_ROUTE = '/api/admin/catalog/photos';
export const PHOTO_LOG = { updated: 'UPDATE_PRODUCT_PHOTO', retouched: 'RETOUCH_PRODUCT_PHOTO', restored: 'RESTORE_PRODUCT_PHOTO' } as const;
/** Fotos que se preparan a la vez. */
export const PHOTO_WORKERS = 2;

/** Lado máximo de la foto que se envía a la IA, y peso máximo (Vercel no acepta más de 4.5 MB). */
export const CUTOUT_MAX_SIDE = 2048;
export const CUTOUT_MAX_BYTES = 4 * 1024 * 1024;

/** Nano Banana 3: el único de su familia que devuelve transparencia real. Exige facturación activa. */
export const NANO_BANANA = {
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/interactions',
    apiRevision: '2026-05-20',
    model: 'gemini-nano-banana-3',
    imageSize: '2K',
    thinkingLevel: 'minimal',
    timeoutMs: 50_000,
} as const;

/** Cabecera que avisa si el resultado usa la foto real o la versión redibujada por la IA. */
export const CUTOUT_SOURCE_HEADER = 'X-Cutout-Source';
export type CutoutSource = 'photo' | 'redrawn';
