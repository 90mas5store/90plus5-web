/**
 * Versiones optimizadas de imágenes (WebP en anchos fijos) generadas al subir.
 *
 * Única fuente de verdad para: qué anchos existen, dónde se guardan y qué imágenes
 * las tienen. Lo usan el cargador de next/image (cliente), la ruta que las genera
 * (servidor) y el proceso de las imágenes ya existentes.
 *
 * Convención de rutas en Storage:
 *   original:  products/1790341353537-abc.jpeg
 *   versión:   products/variants/w640/1790341353537-abc.webp
 */

/** Anchos generados (px). Cubren miniaturas, tarjetas (1x/2x), ficha y héroes. */
export const VARIANT_WIDTHS = [256, 640, 1080, 1600] as const;
export type VariantWidth = (typeof VARIANT_WIDTHS)[number];

/** Calidad WebP: buen equilibrio peso/nitidez para fotos de producto. */
export const VARIANT_QUALITY = 78;

/** Carpeta (dentro del bucket) donde viven las versiones. */
export const VARIANT_FOLDER = 'variants';

/** Buckets cuyas imágenes públicas se optimizan. */
export const VARIANT_BUCKETS = ['products'] as const;

/** Carpetas que nunca se optimizan (privadas o no son fotos de catálogo). */
const EXCLUDED_PREFIXES = [`${VARIANT_FOLDER}/`, 'payment-proofs/'];

/** Solo formatos raster que vale la pena recomprimir (no SVG, GIF animado ni video). */
const ELIGIBLE_EXTENSIONS = /\.(jpe?g|png|webp|avif)$/i;

const PUBLIC_OBJECT_SEGMENT = '/storage/v1/object/public/';

export interface StorageObjectRef {
    /** Origen del proyecto Supabase, p. ej. https://xxxx.supabase.co */
    origin: string;
    bucket: string;
    /** Ruta del objeto dentro del bucket (sin query string) */
    path: string;
}

/** Descompone una URL pública de Supabase Storage. Devuelve null si no lo es. */
export function parseStoragePublicUrl(url: string): StorageObjectRef | null {
    if (!url) return null;
    const idx = url.indexOf(PUBLIC_OBJECT_SEGMENT);
    if (idx === -1) return null;
    const origin = url.slice(0, idx);
    const rest = url.slice(idx + PUBLIC_OBJECT_SEGMENT.length).split(/[?#]/)[0];
    const slash = rest.indexOf('/');
    if (slash <= 0) return null;
    return {
        origin,
        bucket: rest.slice(0, slash),
        path: decodeURIComponent(rest.slice(slash + 1)),
    };
}

/** ¿Este objeto debe tener versiones optimizadas? */
export function isVariantEligible(bucket: string, path: string): boolean {
    if (!(VARIANT_BUCKETS as readonly string[]).includes(bucket)) return false;
    if (EXCLUDED_PREFIXES.some((prefix) => path.startsWith(prefix))) return false;
    return ELIGIBLE_EXTENSIONS.test(path);
}

/** Ruta de la versión de un ancho dado: variants/w640/<ruta-sin-extensión>.webp */
export function variantPathFor(path: string, width: VariantWidth): string {
    const withoutExt = path.replace(/\.[^./]+$/, '');
    return `${VARIANT_FOLDER}/w${width}/${withoutExt}.webp`;
}

/** Ancho de versión más chico que cubre el ancho pedido (o el mayor disponible). */
export function pickVariantWidth(requested: number): VariantWidth {
    return VARIANT_WIDTHS.find((w) => w >= requested) ?? VARIANT_WIDTHS[VARIANT_WIDTHS.length - 1];
}

/**
 * URL optimizada para una imagen y un ancho pedido.
 * Si la imagen no es elegible (otro host, SVG, video, comprobantes…), devuelve la original.
 */
export function getOptimizedImageUrl(src: string, requestedWidth: number): string {
    const ref = parseStoragePublicUrl(src);
    if (!ref || !isVariantEligible(ref.bucket, ref.path)) return src;
    const width = pickVariantWidth(requestedWidth);
    const encodedPath = variantPathFor(ref.path, width)
        .split('/')
        .map(encodeURIComponent)
        .join('/');
    return `${ref.origin}${PUBLIC_OBJECT_SEGMENT}${ref.bucket}/${encodedPath}`;
}
