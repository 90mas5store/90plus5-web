import { PHOTO_FRAME } from '@/lib/config/productPhoto';
import { findGarment, frameGarment, moveWith, type Rect } from '@/lib/images/photoFrame';

export interface FramedPhoto { canvas: HTMLCanvasElement; originalPlacement: Rect }

/**
 * Pasa la prenda al lienzo que comparten todas las fotos, centrada y del mismo tamaño.
 * Devuelve null si la foto todavía tiene fondo: no hay prenda que medir.
 */
export function framePhoto(source: HTMLCanvasElement, originalPlacement: Rect): FramedPhoto | null {
    const pixels = source.getContext('2d', { willReadFrequently: true })?.getImageData(0, 0, source.width, source.height);
    const garment = pixels && findGarment(pixels);
    if (!garment) return null;

    const target = frameGarment(garment);
    const canvas = document.createElement('canvas');
    canvas.width = PHOTO_FRAME.width;
    canvas.height = PHOTO_FRAME.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, garment.x, garment.y, garment.width, garment.height, target.x, target.y, target.width, target.height);
    return { canvas, originalPlacement: moveWith(originalPlacement, garment, target) };
}
