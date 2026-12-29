/** Arreglos del contorno de un recorte. Trabajan sobre los pixeles RGBA de la foto. */

type Pixels = Uint8ClampedArray;

const SOLID = 180;
const VISIBLE = 128;
const EXPAND_PASSES = 2;

/** ¿Alguno de los cuatro vecinos cumple? `i` es la posición del canal de transparencia. */
const someNeighbor = (data: Pixels, i: number, row: number, test: (alpha: number) => boolean) =>
    test(data[i - row]) || test(data[i + row]) || test(data[i - 4]) || test(data[i + 4]);

function eachInner(width: number, height: number, visit: (alphaIndex: number) => void) {
    for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) visit((y * width + x) * 4 + 3);
}

/** Corre el borde 2 pixeles hacia afuera y recupera esa tela de la foto original. */
export function expandEdges(cutout: Pixels, original: Pixels, width: number, height: number): Pixels {
    let current = cutout;
    for (let pass = 0; pass < EXPAND_PASSES; pass++) {
        const next = new Uint8ClampedArray(current);
        eachInner(width, height, (i) => {
            if (current[i] >= VISIBLE || !someNeighbor(current, i, width * 4, (alpha) => alpha > SOLID)) return;
            next[i - 3] = original[i - 3];
            next[i - 2] = original[i - 2];
            next[i - 1] = original[i - 1];
            next[i] = 255;
        });
        current = next;
    }
    return current;
}

/** Quita 1 pixel de todo el borde, donde suele quedar una línea del fondo. */
export function contractEdges(cutout: Pixels, width: number, height: number): Pixels {
    const next = new Uint8ClampedArray(cutout);
    eachInner(width, height, (i) => {
        if (cutout[i] > VISIBLE && someNeighbor(cutout, i, width * 4, (alpha) => alpha === 0)) next[i] = 0;
    });
    return next;
}
