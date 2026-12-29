type Rgba = readonly [red: number, green: number, blue: number, alpha: number];

/** Diferencia máxima entre esquinas para considerar que la foto tiene un fondo liso. */
const MAX_SPREAD = 26;
const OPAQUE = 250;

/**
 * Color del fondo de una foto a partir de sus esquinas, o `null` si es transparente o no es liso.
 * Sirve para que el marco continúe el fondo de la foto en vez de dejarle franjas a los lados.
 */
export function backdropFromCorners(corners: readonly Rgba[]): string | null {
    if (corners.length === 0 || corners.some(([, , , alpha]) => alpha < OPAQUE)) return null;

    const channels = [0, 1, 2].map((channel) => corners.map((corner) => corner[channel]));
    if (channels.some((values) => Math.max(...values) - Math.min(...values) > MAX_SPREAD)) return null;

    const average = channels.map((values) => Math.round(values.reduce((sum, value) => sum + value, 0) / values.length));
    return `rgb(${average.join(' ')})`;
}

/** Lee las esquinas de una imagen ya descargada. Devuelve `null` si el navegador no deja leerla. */
export function readBackdrop(image: HTMLImageElement): string | null {
    const side = 32;
    const canvas = document.createElement('canvas');
    canvas.width = side;
    canvas.height = side;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return null;

    try {
        context.drawImage(image, 0, 0, side, side);
        const last = side - 2;
        return backdropFromCorners(
            [[1, 1], [last, 1], [1, last], [last, last]].map(([x, y]) => {
                const [r, g, b, a] = context.getImageData(x, y, 1, 1).data;
                return [r, g, b, a] as const;
            })
        );
    } catch {
        return null;
    }
}
