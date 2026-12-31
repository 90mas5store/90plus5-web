/** Pocas, para no llenar la memoria del celular. */
const MAX_PHOTOS = 4;
const photos = new Map<string, Blob>();

/** Guarda en memoria una foto recién subida o descargada, para que el editor no la vuelva a bajar. */
export function rememberPhoto(url: string, photo: Blob): void {
    photos.delete(url);
    photos.set(url, photo);
    const [oldest] = photos.keys();
    if (photos.size > MAX_PHOTOS) photos.delete(oldest);
}

export const recentPhoto = (url: string): Blob | undefined => photos.get(url);
