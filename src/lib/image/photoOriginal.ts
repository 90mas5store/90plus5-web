import { PHOTOS_API_ROUTE } from '@/lib/config/productPhoto';
import type { Rect } from '@/lib/images/photoFrame';
import { makeUniformPhoto } from './uniformPhoto';

/** Foto con fondo de la que salió un recorte, y su lugar dentro de él. Permite retocarlo otro día. */
export interface PhotoOriginal { original: string; placement: Rect }

export async function findPhotoOriginal(photo: string): Promise<PhotoOriginal | null> {
    const res = await fetch(`${PHOTOS_API_ROUTE}?${new URLSearchParams({ photo })}`);
    if (!res.ok) throw new Error('No se pudo buscar la foto original');
    const { original, placement } = (await res.json()) as { original: string | null; placement: Rect | null };
    if (!original) return null;
    if (placement) return { original, placement };
    // Los primeros cambios no guardaban el lugar: se vuelve a calcular con el mismo recorte
    const again = await makeUniformPhoto(original, new AbortController().signal);
    return again && { original, placement: again.originalPlacement };
}

export async function savePhotoOriginal(photo: string, { original, placement }: PhotoOriginal): Promise<void> {
    const res = await fetch(PHOTOS_API_ROUTE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ photo, original, placement }),
    });
    if (!res.ok) throw new Error('No se pudo guardar la foto original');
}
