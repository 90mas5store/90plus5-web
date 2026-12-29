import type { BackgroundSample } from './backgroundSample';

export interface Point {
    x: number;
    y: number;
}

interface SmartRestoreInput {
    /** El pedazo del recorte bajo el pincel. Se modifica aquí mismo. */
    target: Uint8ClampedArray;
    /** El mismo pedazo de la foto original. */
    source: Uint8ClampedArray;
    width: number;
    height: number;
    /** Trazo del pincel, medido desde la esquina del pedazo. */
    from: Point;
    to: Point;
    radius: number;
    background: BackgroundSample;
}

const SOLID = 180;

/** Distancia al cuadrado de un punto al trazo: sin huecos aunque el dedo vaya rápido. */
function distanceToStroke(x: number, y: number, from: Point, to: Point): number {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = dx * dx + dy * dy;
    const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((x - from.x) * dx + (y - from.y) * dy) / length));
    return (x - from.x - t * dx) ** 2 + (y - from.y - t * dy) ** 2;
}

/** Devuelve la tela que toca el pincel y se salta el fondo y su sombra. */
export function smartRestore({ target, source, width, height, from, to, radius, background }: SmartRestoreInput): void {
    const size = width * height;
    const { red, green, blue, tolerance } = background;
    const backgroundLight = (red + green + blue) / 3;
    const light = (i: number) => (source[i] + source[i + 1] + source[i + 2]) / 3;

    const inBrush = new Uint8Array(size);
    let solidLight = 0;
    let solidCount = 0;
    for (let at = 0; at < size; at++) {
        if (distanceToStroke(at % width, Math.floor(at / width), from, to) > radius * radius) continue;
        inBrush[at] = 1;
        if (target[at * 4 + 3] >= SOLID) {
            solidLight += light(at * 4);
            solidCount++;
        }
    }

    // En una prenda clara, un gris apenas más oscuro que el fondo es sombra y no tela
    const isLightFabric = solidCount > 0 && solidLight / solidCount >= backgroundLight - 4;
    const isShadow = (i: number) => {
        const saturation = Math.max(source[i], source[i + 1], source[i + 2]) - Math.min(source[i], source[i + 1], source[i + 2]);
        return saturation <= 12 && light(i) <= backgroundLight - 1 && light(i) >= backgroundLight - 38;
    };
    const isFabric = (at: number) => {
        const i = at * 4;
        const difference = Math.max(Math.abs(source[i] - red), Math.abs(source[i + 1] - green), Math.abs(source[i + 2] - blue));
        return inBrush[at] === 1 && difference > tolerance && !(isLightFabric && isShadow(i));
    };

    // Crece desde la tela que ya está, para no saltar sobre el fondo hacia sombras sueltas
    const visited = new Uint8Array(size);
    const queue = new Int32Array(size);
    let end = 0;
    const visit = (at: number) => {
        visited[at] = 1;
        queue[end++] = at;
    };
    if (solidCount > 0) {
        for (let at = 0; at < size; at++) if (inBrush[at] && target[at * 4 + 3] >= SOLID) visit(at);
    } else {
        const x = Math.max(0, Math.min(width - 1, Math.round(to.x)));
        const y = Math.max(0, Math.min(height - 1, Math.round(to.y)));
        if (isFabric(y * width + x)) visit(y * width + x);
    }
    const tryVisit = (at: number) => {
        if (!visited[at] && isFabric(at)) visit(at);
    };
    for (let start = 0; start < end; start++) {
        const at = queue[start];
        const x = at % width;
        if (x > 0) tryVisit(at - 1);
        if (x < width - 1) tryVisit(at + 1);
        if (at >= width) tryVisit(at - width);
        if (at < size - width) tryVisit(at + width);
        if (!isFabric(at)) continue;
        const i = at * 4;
        target[i] = source[i];
        target[i + 1] = source[i + 1];
        target[i + 2] = source[i + 2];
        target[i + 3] = 255;
    }
}
