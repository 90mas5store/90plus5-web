import sharp from 'sharp';
import { fetchCatalogPhoto } from './catalogPhoto.server';

/** Google y las redes piden al menos 1200 px de ancho para mostrarla en grande. */
const WIDTH = 1200;
const QUALITY = 82;

/** JPEG sobre blanco: el formato que aceptan todos los que leen la foto desde afuera. */
export const toShareJpeg = (photo: Buffer): Promise<Buffer> =>
    sharp(photo)
        .rotate()
        .resize({ width: WIDTH, withoutEnlargement: true })
        .flatten({ background: '#ffffff' })
        .jpeg({ quality: QUALITY, mozjpeg: true })
        .toBuffer();

export async function getShareImage(path: string): Promise<Buffer | null> {
    const photo = await fetchCatalogPhoto(path, WIDTH);
    return photo && toShareJpeg(photo);
}
