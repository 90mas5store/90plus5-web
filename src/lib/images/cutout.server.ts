import { unstable_cache } from 'next/cache';
import sharp from 'sharp';
import { VARIANT_BUCKETS, getOptimizedImageUrl, isVariantEligible, parseStoragePublicUrl } from './variants';

const SIZE = { width: 720, height: 900 };
/** Basta la versión liviana: la camisa se muestra a menos de 250 px. */
const SOURCE_WIDTH = 640;
/** Un borde así de claro cuenta como fondo blanco. */
const MIN_WHITE = 225;
/** Diferencia máxima con el fondo, por canal, para seguir siendo fondo. */
const TOLERANCE = 14;
/** Una camisa bien recortada es casi igual de los dos lados; si el recorte se comió un pedazo, no. */
const MIN_SYMMETRY = 0.79;
/** Alto entre ancho de una camisa colgada: deja fuera zapatos, gorras y fotos sin recortar. */
const SHAPE = { min: 0.9, max: 1.75 };

/** Parecido (0 a 1) entre la silueta y su reflejo, y proporción de la prenda. */
function readShape(data: Buffer, width: number, height: number) {
    let left = width, right = 0, top = height, bottom = 0;
    const isShirt = (x: number, y: number) => data[(y * width + x) * 4 + 3] > 127;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        if (!isShirt(x, y)) continue;
        left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
    if (right <= left) return { symmetry: 0, ratio: 0 };
    let both = 0, any = 0;
    for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) {
        const a = isShirt(x, y), b = isShirt(left + right - x, y);
        if (a && b) both++;
        if (a || b) any++;
    }
    return { symmetry: both / any, ratio: (bottom - top) / (right - left) };
}

/** Borra el fondo blanco desde los bordes hacia adentro: el blanco de la camisa no se toca. */
async function eraseWhite(data: Buffer, width: number, height: number, background: number[]) {
    const total = width * height;
    const isBackground = new Uint8Array(total);
    const pending: number[] = [];
    const visit = (i: number) => {
        if (isBackground[i] || background.some((value, channel) => Math.abs(data[i * 4 + channel] - value) > TOLERANCE)) return;
        isBackground[i] = 1;
        pending.push(i);
    };
    for (let x = 0; x < width; x++) { visit(x); visit(total - 1 - x); }
    for (let y = 0; y < height; y++) { visit(y * width); visit(y * width + width - 1); }
    for (let i = pending.pop(); i !== undefined; i = pending.pop()) {
        const x = i % width;
        if (x > 0) visit(i - 1);
        if (x < width - 1) visit(i + 1);
        if (i >= width) visit(i - width);
        if (i < total - width) visit(i + width);
    }
    const mask = Buffer.from(isBackground.map((value) => (value ? 0 : 255)));
    // Borde suave y un pixel hacia adentro, para que no quede un halo blanco
    const soft = await sharp(mask, { raw: { width, height, channels: 1 } }).blur(1.1).linear(2, -200).extractChannel(0).raw().toBuffer();
    for (let i = 0; i < total; i++) data[i * 4 + 3] = soft[i];
}

/** Camisa sin fondo en WebP, o null si la foto no se puede recortar bien (maniquí, percha, fondo de color). */
export async function cutOutShirt(photo: Buffer): Promise<Buffer | null> {
    const { data, info: { width, height } } = await sharp(photo).rotate().ensureAlpha()
        .resize({ ...SIZE, fit: 'inside', withoutEnlargement: true }).raw().toBuffer({ resolveWithObject: true });
    const corners = [0, width - 1, (height - 1) * width, height * width - 1].map((i) => data.subarray(i * 4, i * 4 + 4));

    if (!corners.every((corner) => corner[3] < 30)) {
        const background = [0, 1, 2].map((channel) => corners.reduce((sum, corner) => sum + corner[channel], 0) / corners.length);
        if (Math.min(...background) < MIN_WHITE) return null;
        await eraseWhite(data, width, height, background);
    }
    const { symmetry, ratio } = readShape(data, width, height);
    if (symmetry < MIN_SYMMETRY || ratio < SHAPE.min || ratio > SHAPE.max) return null;

    // Todas empiezan en el cuello: así cuelgan a la misma altura
    const trimmed = await sharp(data, { raw: { width, height, channels: 4 } }).trim({ background: '#00000000', threshold: 20 }).png().toBuffer();
    return sharp(trimmed).resize({ width: 480, height: 640, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
}

/** Descarga y recorta una foto del catálogo. Solo lee del almacenamiento de la tienda. */
export async function cutOutStoragePath(path: string): Promise<Buffer | null> {
    const [bucket] = VARIANT_BUCKETS;
    if (path.includes('..') || !isVariantEligible(bucket, path)) return null;
    const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${path.split('/').map(encodeURIComponent).join('/')}`;
    // Guardable: con "no-store", Next no deja usarla al armar la portada
    const read = (source: string) => fetch(source, { cache: 'force-cache', signal: AbortSignal.timeout(15_000) });
    let response = await read(getOptimizedImageUrl(url, SOURCE_WIDTH));
    if (!response.ok) response = await read(url);
    if (!response.ok) return null;
    return cutOutShirt(Buffer.from(await response.arrayBuffer()));
}

/** Ancho entre alto ya recortada, o null si no se puede mostrar sin fondo. Se guarda: cada foto se analiza una sola vez. */
const readRatio = unstable_cache(async (path: string) => {
    const image = await cutOutStoragePath(path);
    if (!image) return null;
    const { width, height } = await sharp(image).metadata();
    return width && height ? Number((width / height).toFixed(3)) : null;
}, ['shirt-cutout-v2']);

export async function getCutoutRatio(image: string): Promise<number | null> {
    const ref = parseStoragePublicUrl(image);
    if (!ref) return null;
    return readRatio(ref.path).catch((error) => {
        console.error('[cutout]', ref.path, error);
        return null;
    });
}
