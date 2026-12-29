import { PHOTO_FRAME } from '@/lib/config/productPhoto';

/** Cálculos para que todas las prendas queden del mismo tamaño y centradas. Sin canvas: sirve en cliente y servidor. */

export interface Rect { x: number; y: number; width: number; height: number }

interface Pixels { data: ArrayLike<number>; width: number; height: number }

/** Por debajo de esto un pixel cuenta como vacío (recomendación de Google para sus transparencias). */
export const EMPTY_ALPHA = 16;
/** Parte mínima de la foto que debe estar vacía para poder medir la prenda. */
const MIN_EMPTY_SHARE = 0.02;
/** Parte vacía desde la que una foto recién subida ya viene recortada (más que unas esquinas redondeadas). */
export const ALREADY_CUT_SHARE = 0.15;
/** Una fila o columna con menos prenda que esto es una mancha suelta, no parte de la prenda. */
const MIN_LINE_SHARE = 0.004;

/** Zona que ocupa la prenda, o null si la foto todavía tiene fondo (o está vacía). */
export function findGarment({ data, width, height }: Pixels, minEmptyShare = MIN_EMPTY_SHARE): Rect | null {
    const rows = new Uint32Array(height);
    const columns = new Uint32Array(width);
    let filled = 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        if (data[(y * width + x) * 4 + 3] < EMPTY_ALPHA) continue;
        rows[y]++; columns[x]++; filled++;
    }
    if (filled === 0 || 1 - filled / (width * height) < minEmptyShare) return null;

    const range = (counts: Uint32Array, across: number) => {
        const min = Math.max(1, across * MIN_LINE_SHARE);
        const first = counts.findIndex((count) => count >= min);
        let last = counts.length - 1;
        while (last > first && counts[last] < min) last--;
        return first < 0 ? null : { start: first, size: last - first + 1 };
    };
    const horizontal = range(columns, height);
    const vertical = range(rows, width);
    if (!horizontal || !vertical) return null;
    return { x: horizontal.start, y: vertical.start, width: horizontal.size, height: vertical.size };
}

/** Dónde va la prenda dentro del lienzo final: lo más grande posible y centrada. */
export function frameGarment(garment: Rect): Rect {
    const scale = Math.min(
        (PHOTO_FRAME.width * PHOTO_FRAME.maxWidthRatio) / garment.width,
        (PHOTO_FRAME.height * PHOTO_FRAME.maxHeightRatio) / garment.height
    );
    const width = garment.width * scale;
    const height = garment.height * scale;
    return { x: (PHOTO_FRAME.width - width) / 2, y: (PHOTO_FRAME.height - height) / 2, width, height };
}

/** Lleva `rect` del lienzo anterior al nuevo, donde `from` pasó a ocupar el lugar de `to`. */
export function moveWith(rect: Rect, from: Rect, to: Rect): Rect {
    const scale = to.width / from.width;
    return {
        x: to.x + (rect.x - from.x) * scale,
        y: to.y + (rect.y - from.y) * scale,
        width: rect.width * scale,
        height: rect.height * scale,
    };
}
