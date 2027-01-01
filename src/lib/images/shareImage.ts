import { SITE_URL } from '@/lib/config/site';
import { VARIANT_BUCKETS, isVariantEligible, parseStoragePublicUrl } from './variants';

/** Ruta que entrega las fotos en JPEG liviano a Google, Meta y las apps de mensajes. */
export const SHARE_IMAGE_ROUTE = '/fotos';
export const SHARE_IMAGE_EXTENSION = '.jpg';

/**
 * Dirección de una foto para quien la lee desde afuera de la tienda. En JPEG porque el catálogo
 * de Meta pide JPEG o PNG, y desde nuestro dominio para no gastar el tráfico del almacenamiento.
 * Lo que no es una foto del catálogo queda igual.
 */
export function shareImageUrl(image: string): string {
    const ref = parseStoragePublicUrl(image);
    if (!ref || ref.bucket !== VARIANT_BUCKETS[0] || !isVariantEligible(ref.bucket, ref.path)) return image;
    return `${SITE_URL}${SHARE_IMAGE_ROUTE}/${ref.path.split('/').map(encodeURIComponent).join('/')}${SHARE_IMAGE_EXTENSION}`;
}
