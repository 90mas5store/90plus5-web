import { getOptimizedImageUrl } from './variants';

/**
 * Cargador global de next/image (configurado en next.config.mjs → images.loaderFile).
 *
 * - Fotos del bucket de Supabase: sirve la versión WebP pre-generada más cercana al ancho
 *   pedido (sin pasar por Vercel Image Optimization → sin tope mensual de transformaciones).
 * - Todo lo demás (archivos locales de /public, SVG, otros dominios): se sirve tal cual.
 *
 * `quality` se ignora: las versiones ya se generan con calidad fija (VARIANT_QUALITY).
 */
export default function imageLoader({ src, width }: { src: string; width: number; quality?: number }): string {
    return getOptimizedImageUrl(src, width);
}
