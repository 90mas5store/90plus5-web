import {
    CUTOUT_API_ROUTE, CUTOUT_FREE_PARAM, CUTOUT_MAX_SIDE, CUTOUT_NOT_PLAIN_STATUS, CUTOUT_SOURCE_HEADER,
    type CutoutSource,
} from '@/lib/config/productPhoto';
import { canvasToBlob, drawToCanvas, loadImageCorsSafe } from './browserImage';

export function isAbortError(err: unknown): boolean {
    return err instanceof Error && err.name === 'AbortError';
}

/** El fondo no es liso: no se puede recortar gratis. */
export class NotPlainError extends Error {}

/** Foto lista para enviar: JPEG sobre blanco y sin pasar del tamaño que usa la IA. */
async function toUploadablePhoto(imageSource: Blob | string): Promise<Blob> {
    const { img, cleanup } = await loadImageCorsSafe(imageSource);
    try {
        return await canvasToBlob(drawToCanvas(img, CUTOUT_MAX_SIDE, '#ffffff'), 'image/jpeg', 0.92);
    } finally {
        cleanup();
    }
}

/** Quita el fondo en el servidor. El resultado tiene las mismas proporciones que la foto. Con `freeOnly` nunca usa la IA de pago. */
export async function removeImageBackground(
    imageSource: Blob | string,
    signal?: AbortSignal,
    freeOnly = false
): Promise<{ blob: Blob; source: CutoutSource }> {
    const photo = await toUploadablePhoto(imageSource);
    const response = await fetch(freeOnly ? `${CUTOUT_API_ROUTE}?${CUTOUT_FREE_PARAM}=1` : CUTOUT_API_ROUTE, {
        method: 'POST',
        headers: { 'Content-Type': photo.type },
        body: photo,
        signal,
    });
    if (!response.ok) {
        const body = await response.json().catch(() => null);
        const message = body?.error || 'No se pudo quitar el fondo. Probá de nuevo.';
        throw response.status === CUTOUT_NOT_PLAIN_STATUS ? new NotPlainError(message) : new Error(message);
    }
    return {
        blob: await response.blob(),
        source: response.headers.get(CUTOUT_SOURCE_HEADER) === 'redrawn' ? 'redrawn' : 'photo',
    };
}
