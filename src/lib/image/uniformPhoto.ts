import { CUTOUT_MAX_SIDE, PHOTO_FRAME } from '@/lib/config/productPhoto';
import { ALREADY_CUT_SHARE, findGarment, frameGarment, type Rect } from '@/lib/images/photoFrame';
import { getOptimizedImageUrl } from '@/lib/images/variants';
import { canvasToBlob, drawToCanvas, loadImageCorsSafe } from './browserImage';
import { framePhoto } from './framePhoto';
import { removeImageBackground } from './removeBackground';

export interface UniformPhoto { blob: Blob; originalPlacement: Rect }

/** Diferencia (en pixeles del lienzo final) que ya no se nota entre dos fotos. */
const SAME_FRAME_GAP = 12;

async function load(source: Blob | string, maxSide?: number): Promise<HTMLCanvasElement> {
    const { img, cleanup } = await loadImageCorsSafe(source);
    try {
        return drawToCanvas(img, maxSide);
    } finally {
        cleanup();
    }
}

const cutGarment = (canvas: HTMLCanvasElement) => {
    const pixels = canvas.getContext('2d', { willReadFrequently: true })?.getImageData(0, 0, canvas.width, canvas.height);
    return pixels ? findGarment(pixels, ALREADY_CUT_SHARE) : null;
};

function isUniform(canvas: HTMLCanvasElement, garment: Rect): boolean {
    if (canvas.width !== PHOTO_FRAME.width || canvas.height !== PHOTO_FRAME.height) return false;
    const target = frameGarment(garment);
    return (['x', 'y', 'width', 'height'] as const).every((side) => Math.abs(target[side] - garment[side]) <= SAME_FRAME_GAP);
}

/** WebP: pesa mucho menos que PNG y conserva la transparencia. */
const toWebp = (canvas: HTMLCanvasElement) => canvasToBlob(canvas, 'image/webp', 0.92);

export const compressPhoto = async (photo: Blob) => toWebp(await load(photo));

/**
 * Deja una foto existente sin fondo y del mismo tamaño que las demás, sin gastar en la IA.
 * Devuelve null si ya estaba así. Lanza NotPlainError si su fondo no se puede quitar gratis.
 */
export async function makeUniformPhoto(url: string, signal: AbortSignal): Promise<UniformPhoto | null> {
    // La versión liviana conserva el tamaño del lienzo: basta para saber si ya está lista, sin bajar la original
    const light = getOptimizedImageUrl(url, PHOTO_FRAME.width);
    const preview = light === url ? null : await load(light).catch(() => null);
    const lightGarment = preview && cutGarment(preview);
    if (preview && lightGarment && isUniform(preview, lightGarment)) return null;
    signal.throwIfAborted();

    let canvas = await load(url, CUTOUT_MAX_SIDE);
    signal.throwIfAborted();
    const garment = cutGarment(canvas);
    if (garment && isUniform(canvas, garment)) return null;
    if (!garment) canvas = await load((await removeImageBackground(url, signal, true)).blob);

    const framed = framePhoto(canvas, { x: 0, y: 0, width: canvas.width, height: canvas.height });
    if (!framed) throw new Error('No se encontró la prenda en la foto.');
    return { blob: await toWebp(framed.canvas), originalPlacement: framed.originalPlacement };
}
