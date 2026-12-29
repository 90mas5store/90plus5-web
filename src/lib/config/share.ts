import { SITE_CONFIG } from './site';
import { SOCIAL_NETWORKS } from './socialLinks';

export const WHATSAPP_SOURCE = 'whatsapp';

/** Dónde se comparten enlaces de la tienda. El `id` viaja en el enlace y Analíticas lo reconoce como canal. */
export const LINK_CHANNELS: readonly { id: string; label: string }[] = [
    ...SOCIAL_NETWORKS.map(({ id, label }) => ({ id, label })),
    { id: WHATSAPP_SOURCE, label: 'WhatsApp' },
];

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

/** Cupón de día de partido. El porcentaje y su vigencia salen de la base de datos. */
export const MATCH_PROMO_CODE = 'MATCHDAY';
