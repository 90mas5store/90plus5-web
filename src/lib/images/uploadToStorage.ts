import type { SupabaseClient } from '@supabase/supabase-js';
import { isVariantEligible } from './variants';

const CONTENT_TYPE_BY_EXT: Record<string, string> = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    avif: 'image/avif',
    svg: 'image/svg+xml',
    gif: 'image/gif',
    mp4: 'video/mp4',
    webm: 'video/webm',
};

const NO_CONNECTION = 'No hay conexión con la tienda. Esperá un momento y volvé a subir la imagen.';

export interface UploadToStorageOptions {
    bucket?: string;
    /** Carpeta dentro del bucket (sin barra final), p. ej. "banners" o "logos" */
    folder?: string;
}

/**
 * Sube un archivo del admin a Supabase Storage y, si es una foto, espera a que el
 * servidor genere sus versiones optimizadas antes de devolver la URL pública.
 * Así la tienda nunca pide una versión que todavía no existe.
 */
export async function uploadToStorage(
    supabase: SupabaseClient,
    file: File,
    { bucket = 'products', folder }: UploadToStorageOptions = {}
): Promise<string> {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const contentType = file.type || CONTENT_TYPE_BY_EXT[ext] || 'application/octet-stream';
    const name = `${Date.now()}-${Math.random().toString(36).substring(2)}.${ext}`;
    const path = folder ? `${folder}/${name}` : name;

    const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(path, file, { cacheControl: '31536000', upsert: false, contentType });
    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from(bucket).getPublicUrl(path);

    if (isVariantEligible(bucket, path)) {
        await requestImageVariants(data.publicUrl);
    }

    return data.publicUrl;
}

/** Pide al servidor las versiones optimizadas (un reintento ante fallos transitorios). */
export async function requestImageVariants(publicUrl: string): Promise<void> {
    let lastError = 'No se pudieron generar las versiones optimizadas de la imagen';
    for (let attempt = 0; attempt < 2; attempt++) {
        const res = await fetch('/api/admin/images/variants', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: publicUrl }),
        }).catch(() => null);
        if (!res) {
            lastError = NO_CONNECTION;
            continue;
        }
        if (res.ok) return;
        const body = await res.json().catch(() => null);
        lastError = body?.error || lastError;
    }
    throw new Error(lastError);
}
