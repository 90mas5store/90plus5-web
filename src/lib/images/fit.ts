export interface Size {
    width: number;
    height: number;
}

export interface FittedImage extends Size {
    /** Margen a cada lado dentro del marco (0 si la foto lo llena). */
    offsetX: number;
    offsetY: number;
}

/**
 * Dónde queda una foto mostrada completa y centrada dentro de su marco (`object-fit: contain`).
 * La lupa necesita estas medidas para ampliar justo el punto que se señala.
 */
export function fitInside(image: Size, frame: Size): FittedImage {
    const scale = Math.min(frame.width / image.width, frame.height / image.height);
    const width = image.width * scale;
    const height = image.height * scale;
    return { width, height, offsetX: (frame.width - width) / 2, offsetY: (frame.height - height) / 2 };
}
