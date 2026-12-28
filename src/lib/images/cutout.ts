import { VARIANT_BUCKETS, isVariantEligible, parseStoragePublicUrl } from './variants';

/** Ruta que sirve la foto de una camisa sin fondo y recortada a la prenda. */
export const CUTOUT_ROUTE = '/recortes';

/** URL sin fondo de una foto del catálogo; null si la foto no está en el almacenamiento de la tienda. */
export function cutoutUrl(image: string): string | null {
    const ref = parseStoragePublicUrl(image);
    if (!ref || ref.bucket !== VARIANT_BUCKETS[0] || !isVariantEligible(ref.bucket, ref.path)) return null;
    return `${CUTOUT_ROUTE}/${ref.path.split('/').map(encodeURIComponent).join('/')}`;
}
