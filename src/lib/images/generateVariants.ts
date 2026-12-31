import sharp from 'sharp';
import { createAdminClient } from '@/lib/supabase/admin';
import {
    VARIANT_WIDTHS,
    VARIANT_QUALITY,
    MASTER_QUALITY,
    isVariantEligible,
    masterPathFor,
    variantPathFor,
} from './variants';

const LIST_PAGE_SIZE = 1000;

/** Lista recursivamente las rutas de archivos de un bucket bajo un prefijo. */
async function listAllPaths(bucket: string, prefix = ''): Promise<string[]> {
    const supabase = createAdminClient();
    const paths: string[] = [];
    let offset = 0;

    for (;;) {
        const { data, error } = await supabase.storage
            .from(bucket)
            .list(prefix, { limit: LIST_PAGE_SIZE, offset, sortBy: { column: 'name', order: 'asc' } });
        if (error) throw new Error(error.message);
        if (!data || data.length === 0) break;

        for (const item of data) {
            const fullPath = prefix ? `${prefix}/${item.name}` : item.name;
            // En Storage, las "carpetas" vienen sin id
            if (item.id === null) paths.push(...(await listAllPaths(bucket, fullPath)));
            else paths.push(fullPath);
        }

        if (data.length < LIST_PAGE_SIZE) break;
        offset += LIST_PAGE_SIZE;
    }

    return paths;
}

/**
 * Originales elegibles del bucket, ordenados. Con `onlyMissing`, excluye los que
 * ya tienen su versión más grande (señal de que ya se procesaron).
 */
export async function listOriginalsNeedingVariants(bucket: string, onlyMissing: boolean): Promise<string[]> {
    const all = await listAllPaths(bucket);
    const originals = all.filter((p) => isVariantEligible(bucket, p)).sort();
    if (!onlyMissing) return originals;

    const largest = VARIANT_WIDTHS[VARIANT_WIDTHS.length - 1];
    const existing = new Set(all);
    return originals.filter((p) => !existing.has(variantPathFor(p, largest)));
}

/** Las versiones nunca cambian (nombre fijo por original): caché de 1 año. */
const VARIANT_CACHE_CONTROL = '31536000';

export interface GenerateVariantsResult {
    path: string;
    status: 'generated' | 'skipped' | 'error';
    reason?: string;
    /** Bytes del original y suma de las versiones generadas (para reportes) */
    originalBytes?: number;
    variantBytes?: number;
}

/** Sube las versiones WebP (una por ancho) de una foto ya descargada. Devuelve cuánto pesan en total. */
async function storeVariants(bucket: string, path: string, original: Buffer, originalType: string): Promise<number> {
    const supabase = createAdminClient();
    // Formatos modernos que todo navegador actual muestra: si ya pesan menos, se reutilizan
    const originalIsModern = /^image\/(webp|avif)$/.test(originalType);
    let variantBytes = 0;

    for (const width of VARIANT_WIDTHS) {
        const webp = await sharp(original, { failOn: 'none' })
            .rotate() // respeta la orientación EXIF de fotos de celular
            .resize({ width, withoutEnlargement: true })
            .webp({ quality: VARIANT_QUALITY, effort: 4 })
            .toBuffer();

        // Nunca servir algo más pesado que el original: si el WebP pesa más,
        // se guarda el original (con su tipo real) en la ruta de la versión.
        const useOriginal = originalIsModern && original.length <= webp.length;
        const body = useOriginal ? original : webp;

        const { error } = await supabase.storage
            .from(bucket)
            .upload(variantPathFor(path, width), body, {
                contentType: useOriginal ? originalType : 'image/webp',
                cacheControl: VARIANT_CACHE_CONTROL,
                upsert: true,
            });
        if (error) throw new Error(error.message);
        variantBytes += body.length;
    }
    return variantBytes;
}

/**
 * Pasa a WebP un PNG en espera: guarda la foto final con sus versiones y borra el PNG.
 * Devuelve la ruta final. Solo borra dentro de la carpeta de espera.
 */
export async function compressInboxPhoto(bucket: string, path: string): Promise<string> {
    const finalPath = masterPathFor(bucket, path);
    if (!finalPath) throw new Error('La foto no está en espera');

    const storage = createAdminClient().storage.from(bucket);
    const { data: blob, error: downloadError } = await storage.download(path);
    if (downloadError || !blob) {
        // Un reintento después de una respuesta perdida: ya había quedado lista
        const { data: isReady } = await storage.exists(finalPath);
        if (isReady) return finalPath;
        throw new Error(downloadError?.message || 'no se pudo descargar');
    }

    const png = Buffer.from(await blob.arrayBuffer());
    const master = await sharp(png, { failOn: 'none' })
        .rotate()
        .webp({ quality: MASTER_QUALITY, alphaQuality: 100, effort: 4 })
        .toBuffer();
    const { error: uploadError } = await storage.upload(finalPath, master, {
        contentType: 'image/webp',
        cacheControl: VARIANT_CACHE_CONTROL,
        upsert: true,
    });
    if (uploadError) throw new Error(uploadError.message);
    await storeVariants(bucket, finalPath, png, 'image/png');

    const { error: removeError } = await storage.remove([path]);
    if (removeError) console.error('[imágenes] No se borró el PNG en espera', path, removeError.message);
    return finalPath;
}

/**
 * Descarga un original de Storage y sube sus versiones WebP (una por ancho).
 * Es idempotente: re-ejecutarlo sobrescribe las mismas rutas.
 */
export async function generateVariantsForObject(bucket: string, path: string): Promise<GenerateVariantsResult> {
    if (!isVariantEligible(bucket, path)) {
        return { path, status: 'skipped', reason: 'no elegible' };
    }

    const supabase = createAdminClient();
    const { data: blob, error: downloadError } = await supabase.storage.from(bucket).download(path);
    if (downloadError || !blob) {
        return { path, status: 'error', reason: downloadError?.message || 'no se pudo descargar' };
    }

    try {
        const original = Buffer.from(await blob.arrayBuffer());
        const variantBytes = await storeVariants(bucket, path, original, blob.type || 'application/octet-stream');
        return { path, status: 'generated', originalBytes: original.length, variantBytes };
    } catch (err) {
        return { path, status: 'error', reason: err instanceof Error ? err.message : 'error desconocido' };
    }
}
