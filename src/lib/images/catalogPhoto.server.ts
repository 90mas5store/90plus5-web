import { VARIANT_BUCKETS, getOptimizedImageUrl, isVariantEligible, storagePublicUrl } from './variants';

/** Descarga una foto del catálogo en su versión liviana. Solo lee del almacenamiento de la tienda; null si no existe. */
export async function fetchCatalogPhoto(path: string, width: number): Promise<Buffer | null> {
    const [bucket] = VARIANT_BUCKETS;
    if (path.includes('..') || !isVariantEligible(bucket, path)) return null;
    const url = storagePublicUrl({ origin: process.env.NEXT_PUBLIC_SUPABASE_URL ?? '', bucket, path });
    // Guardable: con "no-store", Next no deja usarla al armar la portada
    const read = (source: string) => fetch(source, { cache: 'force-cache', signal: AbortSignal.timeout(15_000) });
    let response = await read(getOptimizedImageUrl(url, width));
    if (!response.ok) response = await read(url);
    return response.ok ? Buffer.from(await response.arrayBuffer()) : null;
}
