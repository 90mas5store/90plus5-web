export const PHOTO_ACCEPT = 'image/png,image/jpeg,image/webp,image/avif';
const MAX_MB = 15;

/** Por qué no se puede subir este archivo, o null si se puede. */
export function photoFileProblem(file: Pick<File, 'name' | 'type' | 'size'>): string | null {
    if (!file.type.startsWith('image/') && !/\.(jpe?g|png|webp|avif)$/i.test(file.name)) {
        return `${file.name}: formato no soportado (usá JPG, PNG, WEBP o AVIF)`;
    }
    if (file.size > MAX_MB * 1024 * 1024) return `${file.name} supera el límite de ${MAX_MB} MB`;
    return null;
}
