import { SITE_CONFIG } from './site';

/** Textos del botón «Compartir» y de su menú. */
export const SHARE_COPY = {
    trigger: 'Compartir',
    copied: '¡Enlace copiado!',
    copyFailed: 'No se pudo copiar',
    menuLabel: 'Opciones para compartir',
    copyLink: 'Copiar link',
    whatsapp: 'WhatsApp',
    email: 'Email',
} as const;

/** Mensaje al compartir un producto con un amigo. */
export const PRODUCT_SHARE_MESSAGE = `Encontré esto en ${SITE_CONFIG.nameShort}, está brutal`;

/** Promoción que acompaña al compartir un partido. */
export const MATCH_SHARE_PROMO = {
    code: 'MATCHDAY',
    discountLabel: '10% OFF',
} as const;
