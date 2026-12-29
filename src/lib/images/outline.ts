/** Contorno de una prenda recortada: máscaras (1 = fondo o marcado) y borde suave. Sirve en cliente y servidor. */

/** Radio del alisado, en proporción al lado menor de la foto: tapa los dientes sin redondear cuellos ni mangas. */
const SMOOTH_SHARE = 0.006;
/** Desde aquí un punto es tela sólida y su color es confiable. */
const SOLID_ALPHA = 200;
const smoothRadius = (width: number, height: number) => Math.max(2, Math.round(Math.min(width, height) * SMOOTH_SHARE));

/** Marca con 1 lo que está a `radius` o menos de un punto marcado. */
export function grow(mask: Uint8Array, width: number, height: number, radius: number): Uint8Array {
    const out = mask.slice();
    const last = out.length - width;
    let edge: number[] = [];
    // Solo avanzan los puntos del límite: recorrer toda la foto en cada paso es mucho más lento
    for (let i = 0; i < mask.length; i++) {
        if (!mask[i]) continue;
        const x = i % width;
        if ((x > 0 && !mask[i - 1]) || (x < width - 1 && !mask[i + 1]) || (i >= width && !mask[i - width]) || (i < last && !mask[i + width])) edge.push(i);
    }
    for (let step = 0; step < radius && edge.length > 0; step++) {
        const next: number[] = [];
        const mark = (i: number) => { if (!out[i]) { out[i] = 1; next.push(i); } };
        for (const i of edge) {
            const x = i % width;
            if (x > 0) mark(i - 1);
            if (x < width - 1) mark(i + 1);
            if (i >= width) mark(i - width);
            if (i < last) mark(i + width);
        }
        edge = next;
    }
    return out;
}

/** Promedio de los vecinos hasta `radius`, en filas y columnas. */
function average(values: Float32Array, width: number, height: number, radius: number): Float32Array {
    const size = radius * 2 + 1;
    const rows = new Float32Array(values.length);
    for (let y = 0; y < height; y++) {
        const first = y * width, last = first + width - 1;
        let sum = values[first] * radius;
        for (let i = first; i <= first + radius; i++) sum += values[Math.min(last, i)];
        for (let i = first; i <= last; i++) {
            rows[i] = sum / size;
            sum += values[Math.min(last, i + radius + 1)] - values[Math.max(first, i - radius)];
        }
    }
    // Las columnas se suman fila por fila: recorrerlas de arriba abajo es mucho más lento
    const out = new Float32Array(values.length);
    const sums = new Float32Array(width);
    const row = (y: number) => Math.min(height - 1, Math.max(0, y)) * width;
    for (let y = -radius; y <= radius; y++) for (let x = 0, from = row(y); x < width; x++) sums[x] += rows[from + x];
    for (let y = 0; y < height; y++) {
        const enter = row(y + radius + 1), leave = row(y - radius);
        for (let x = 0, i = y * width; x < width; x++, i++) {
            out[i] = sums[x] / size;
            sums[x] += rows[enter + x] - rows[leave + x];
        }
    }
    return out;
}

/** Alisa el contorno del fondo. Donde `keep` vale 1 no cambia nada. */
export function smoothOutline(background: Uint8Array, width: number, height: number, keep?: Uint8Array): Uint8Array {
    const radius = smoothRadius(width, height);
    let blurred: Float32Array = Float32Array.from(background);
    for (let round = 0; round < 2; round++) blurred = average(blurred, width, height, radius);
    const out = background.slice();
    for (let i = 0; i < out.length; i++) if (!keep?.[i]) out[i] = blurred[i] > 0.5 ? 1 : 0;
    return out;
}

/** Alisa el borde de una foto ya recortada (RGBA). */
export function smoothCutout(rgba: ArrayLike<number>, width: number, height: number): Uint8Array {
    const background = new Uint8Array(width * height);
    const unknown = new Uint8Array(width * height);
    for (let i = 0; i < background.length; i++) {
        background[i] = rgba[i * 4 + 3] < 128 ? 1 : 0;
        // El recorte ya trae limpio el color de la tela: solo falta el de los puntos que se agregan
        unknown[i] = rgba[i * 4 + 3] < SOLID_ALPHA ? 1 : 0;
    }
    return paint(rgba, 4, smoothOutline(background, width, height), unknown, width, height, smoothRadius(width, height) * 2);
}

/**
 * RGBA con borde suave. Donde `unknown` vale 1 el color no sirve (es fondo o viene mezclado con él)
 * y se toma del punto bueno más cercano, hasta `reach` pixeles.
 */
export function paint(
    pixels: ArrayLike<number>, channels: 3 | 4, background: Uint8Array, unknown: Uint8Array, width: number, height: number, reach: number
): Uint8Array {
    const total = width * height;
    const out = new Uint8Array(total * 4);
    const trimmed = grow(background, width, height, 1);
    const known = new Uint8Array(total);
    for (let i = 0; i < total; i++) {
        known[i] = unknown[i] ? 0 : 1;
        for (let c = 0; c < 3; c++) out[i * 4 + c] = pixels[i * channels + c];
    }
    const around = [-1, 1, -width, width, -width - 1, -width + 1, width - 1, width + 1];
    const inside = (i: number) => i >= width && i < total - width && i % width > 0 && i % width < width - 1;
    // Cada vuelta colorea los puntos que tocan color conocido y sigue desde ellos
    const queued = new Uint8Array(total);
    const collect = (from: Iterable<number>) => {
        const found: number[] = [];
        for (const i of from) for (const step of around) {
            const n = i + step;
            if (known[n] || queued[n] || !inside(n)) continue;
            queued[n] = 1;
            found.push(n);
        }
        return found;
    };
    const solid: number[] = [];
    for (let i = 0; i < total; i++) if (known[i] && around.some((step) => known[i + step] === 0)) solid.push(i);
    let edge = collect(solid);
    for (let step = 0; step < reach && edge.length > 0; step++) {
        for (const i of edge) {
            let count = 0, r = 0, g = 0, b = 0;
            for (const offset of around) {
                const n = i + offset;
                if (!known[n]) continue;
                count++; r += out[n * 4]; g += out[n * 4 + 1]; b += out[n * 4 + 2];
            }
            out[i * 4] = r / count; out[i * 4 + 1] = g / count; out[i * 4 + 2] = b / count;
        }
        for (const i of edge) known[i] = 1;
        edge = collect(edge);
    }
    for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
        let sum = 0, count = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx, ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
            count++; sum += trimmed[ny * width + nx] ? 0 : 1;
        }
        out[i * 4 + 3] = Math.round((sum / count) * 255);
    }
    return out;
}
