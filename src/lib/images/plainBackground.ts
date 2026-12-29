/**
 * Recorte gratis, sin IA, para fotos con fondo liso (blanco, gris o de un color).
 * Borra desde los bordes hacia adentro todo lo que se parece al fondo; lo que queda encerrado
 * por la prenda no se toca. Si la foto no permite un recorte confiable, devuelve null.
 */

/** Puntos del borde que se miden por lado. */
const BORDER_SAMPLES = 200;
/** Hasta cuánto puede variar el borde (0 a 255) para considerarlo liso, y parte del borde que debe cumplirlo. */
const MAX_BORDER_NOISE = 7;
const MIN_BORDER_MATCH = 0.75;
const TOLERANCE = { min: 3, max: 14 };
/** Se cierran huecos de hasta el doble de estos pixeles, para que el fondo no entre por una costura clara. */
const GAP_RADIUS = 2;
/** Tamaño razonable de la prenda dentro de la foto. */
const GARMENT_SHARE = { min: 0.08, max: 0.93 };
/** Si con más tolerancia la prenda pierde más que esto, el borde es dudoso y el recorte no es confiable. */
const MAX_INSTABILITY = 0.02;
/** Una pieza suelta más chica que esta parte de la prenda es una sombra o una mancha. */
const MIN_PIECE_SHARE = 0.02;
/** Desde qué diferencia con el fondo la tela es claramente de otro color. */
const FRINGE_CONTRAST = 70;
/**
 * Restos junto a esa tela, en dos pasadas: el ruido de la compresión, muy parecido al fondo pero
 * ancho (dos bloques de JPEG), y la mezcla de colores del contorno, distinta del fondo pero angosta.
 */
const FRINGE_PASSES = [
    { reach: 16, extraGap: 4, depth: 200 },
    { reach: 5, extraGap: 30, depth: 5 },
];

type Plane = [number, number, number];

/** Color del fondo en cada punto: un plano por canal, para seguir los degradados suaves de estudio. */
function fitBackground(rgb: Uint8Array, width: number, height: number): { planes: Plane[]; noise: number } | null {
    const points: { x: number; y: number; i: number }[] = [];
    const add = (x: number, y: number) => points.push({ x: x / width - 0.5, y: y / height - 0.5, i: (y * width + x) * 3 });
    for (let s = 0; s < BORDER_SAMPLES; s++) {
        const x = Math.floor((s / BORDER_SAMPLES) * width);
        const y = Math.floor((s / BORDER_SAMPLES) * height);
        add(x, 0); add(x, height - 1); add(0, y); add(width - 1, y);
    }
    const median = (values: number[]) => values.sort((a, b) => a - b)[values.length >> 1];
    const middle = [0, 1, 2].map((c) => median(points.map((p) => rgb[p.i + c])));
    // Primero la mediana, para que una manga que toca el borde no tuerza el plano
    let planes: Plane[] = middle.map((value) => [value, 0, 0]);
    const distance = (p: { x: number; y: number; i: number }) =>
        Math.max(...planes.map(([a, b, c], channel) => Math.abs(rgb[p.i + channel] - (a + b * p.x + c * p.y))));
    let kept = points.filter((p) => distance(p) <= TOLERANCE.max * 2);
    for (let round = 0; round < 3; round++) {
        if (kept.length < points.length * MIN_BORDER_MATCH) return null;
        planes = [0, 1, 2].map((channel) => solvePlane(kept, (p) => rgb[p.i + channel]));
        kept = points.filter((p) => distance(p) <= TOLERANCE.max);
    }
    const distances = points.map(distance).sort((a, b) => a - b);
    const noise = distances[Math.floor(distances.length * MIN_BORDER_MATCH)];
    return noise <= MAX_BORDER_NOISE ? { planes, noise } : null;
}

/** Mínimos cuadrados de valor = a + b·x + c·y. */
function solvePlane<T extends { x: number; y: number }>(points: T[], value: (point: T) => number): Plane {
    const m = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
    for (const p of points) {
        const row = [1, p.x, p.y];
        const v = value(p);
        for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) m[i][j] += row[i] * row[j]; m[i][3] += row[i] * v; }
    }
    for (let i = 0; i < 3; i++) {
        const pivot = m[i][i] || 1e-9;
        for (let j = i; j < 4; j++) m[i][j] /= pivot;
        for (let k = 0; k < 3; k++) if (k !== i) { const f = m[k][i]; for (let j = i; j < 4; j++) m[k][j] -= f * m[i][j]; }
    }
    return [m[0][3], m[1][3], m[2][3]];
}

/** Marca con 1 lo que está a `radius` o menos de un punto marcado. */
function grow(mask: Uint8Array, width: number, height: number, radius: number): Uint8Array {
    let current = mask;
    for (let step = 0; step < radius; step++) {
        const next = current.slice();
        for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
            if (current[i]) continue;
            if ((x > 0 && current[i - 1]) || (x < width - 1 && current[i + 1]) || (y > 0 && current[i - width]) || (y < height - 1 && current[i + width])) next[i] = 1;
        }
        current = next;
    }
    return current;
}

/** Recorre desde `seeds` por los puntos que `open` permite. */
function flood(seeds: Iterable<number>, open: (i: number) => boolean, width: number, height: number, reached = new Uint8Array(width * height)): { reached: Uint8Array; count: number } {
    const queue = new Int32Array(width * height);
    let head = 0, tail = 0;
    const visit = (i: number) => { if (!reached[i] && open(i)) { reached[i] = 1; queue[tail++] = i; } };
    for (const seed of seeds) visit(seed);
    while (head < tail) {
        const i = queue[head++];
        const x = i % width;
        if (x > 0) visit(i - 1);
        if (x < width - 1) visit(i + 1);
        if (i >= width) visit(i - width);
        if (i < reached.length - width) visit(i + width);
    }
    return { reached, count: tail };
}

function* border(width: number, height: number) {
    for (let x = 0; x < width; x++) { yield x; yield (height - 1) * width + x; }
    for (let y = 0; y < height; y++) { yield y * width; yield y * width + width - 1; }
}

/** Fondo alcanzable desde los bordes sin colarse por huecos angostos. */
function outside(gap: Uint8Array, tolerance: number, width: number, height: number): Uint8Array {
    const garment = new Uint8Array(gap.length);
    for (let i = 0; i < gap.length; i++) garment[i] = gap[i] > tolerance ? 1 : 0;
    const wall = grow(garment, width, height, GAP_RADIUS);
    const { reached } = flood(border(width, height), (i) => !wall[i], width, height);
    // Se recupera el margen que dejó el muro, sin entrar a la prenda
    let result = reached;
    for (let step = 0; step < GAP_RADIUS; step++) {
        const wider = grow(result, width, height, 1);
        for (let i = 0; i < wider.length; i++) if (garment[i]) wider[i] = 0;
        result = wider;
    }
    return result;
}

/** Quita de la prenda las piezas sueltas chicas. Devuelve cuántos pixeles quedan. */
function dropSpecks(background: Uint8Array, width: number, height: number): number {
    const seen = background.slice();
    const queue = new Int32Array(background.length);
    const pieces: { from: number; to: number }[] = [];
    let tail = 0;
    let largest = 0;
    for (let start = 0; start < background.length; start++) {
        if (seen[start]) continue;
        const from = tail;
        const visit = (i: number) => { if (!seen[i]) { seen[i] = 1; queue[tail++] = i; } };
        visit(start);
        for (let head = from; head < tail; head++) {
            const i = queue[head];
            const x = i % width;
            if (x > 0) visit(i - 1);
            if (x < width - 1) visit(i + 1);
            if (i >= width) visit(i - width);
            if (i < background.length - width) visit(i + width);
        }
        pieces.push({ from, to: tail });
        largest = Math.max(largest, tail - from);
    }
    let total = 0;
    for (const { from, to } of pieces) {
        if (to - from >= largest * MIN_PIECE_SHARE) total += to - from;
        else for (let k = from; k < to; k++) background[queue[k]] = 1;
    }
    return total;
}

/**
 * Quita los restos claros que la compresión deja junto a la tela de otro color, y el fondo
 * que quedó en espacios angostos (entre la manga y el cuerpo). Junto a tela parecida al
 * fondo no avanza: ahí un resto y la prenda no se distinguen.
 */
function cleanFringe(background: Uint8Array, gap: Uint8Array, tolerance: number, width: number, height: number) {
    const contrast = new Uint8Array(gap.length);
    for (let i = 0; i < gap.length; i++) contrast[i] = gap[i] >= FRINGE_CONTRAST ? 1 : 0;
    for (const { reach, extraGap, depth } of FRINGE_PASSES) {
        const near = grow(contrast, width, height, reach);
        const limit = tolerance + extraGap;
        let edge: number[] = [];
        for (let i = 0; i < background.length; i++) if (background[i] && near[i]) edge.push(i);
        for (let step = 0; step < depth && edge.length > 0; step++) {
            const next: number[] = [];
            for (const i of edge) {
                const x = i % width;
                for (const n of [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, i - width, i + width]) {
                    if (n < 0 || n >= background.length || background[n] || !near[n] || gap[n] > limit) continue;
                    background[n] = 1;
                    next.push(n);
                }
            }
            edge = next;
        }
    }
}

/** Foto en RGB → RGBA con el fondo transparente, o null si el fondo no es liso o el borde es dudoso. */
export function cutPlainBackground(rgb: Uint8Array, width: number, height: number): Uint8Array | null {
    const fit = fitBackground(rgb, width, height);
    if (!fit) return null;
    const total = width * height;

    const gap = new Uint8Array(total);
    for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
        let worst = 0;
        for (let c = 0; c < 3; c++) {
            const [a, b, d] = fit.planes[c];
            worst = Math.max(worst, Math.abs(rgb[i * 3 + c] - (a + b * (x / width - 0.5) + d * (y / height - 0.5))));
        }
        gap[i] = Math.min(255, Math.round(worst));
    }

    const tolerance = Math.min(TOLERANCE.max, Math.max(TOLERANCE.min, Math.round(fit.noise * 1.5 + 2)));
    const background = outside(gap, tolerance, width, height);
    const garment = dropSpecks(background, width, height);
    if (garment < total * GARMENT_SHARE.min || garment > total * GARMENT_SHARE.max) return null;

    const looser = outside(gap, tolerance + 3, width, height);
    if ((garment - dropSpecks(looser, width, height)) / garment > MAX_INSTABILITY) return null;

    cleanFringe(background, gap, tolerance, width, height);
    dropSpecks(background, width, height);
    return paint(rgb, background, width, height);
}

/** Borde suave, con el color de la tela de más adentro: el del contorno trae mezclado el fondo. */
function paint(rgb: Uint8Array, background: Uint8Array, width: number, height: number): Uint8Array {
    const total = width * height;
    const out = new Uint8Array(total * 4);
    // Un pixel hacia adentro es el contorno; dos más adentro el color ya es puro
    const trimmed = grow(background, width, height, 1);
    let known = grow(background, width, height, 3);
    for (let i = 0; i < total; i++) {
        known[i] = known[i] ? 0 : 1;
        for (let c = 0; c < 3; c++) out[i * 4 + c] = rgb[i * 3 + c];
    }
    for (let step = 0; step < 4; step++) {
        const next = known.slice();
        for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) {
            const i = y * width + x;
            if (known[i]) continue;
            let count = 0, r = 0, g = 0, b = 0;
            for (const n of [i - 1, i + 1, i - width, i + width, i - width - 1, i - width + 1, i + width - 1, i + width + 1]) {
                if (!known[n]) continue;
                count++; r += out[n * 4]; g += out[n * 4 + 1]; b += out[n * 4 + 2];
            }
            if (!count) continue;
            next[i] = 1;
            out[i * 4] = r / count; out[i * 4 + 1] = g / count; out[i * 4 + 2] = b / count;
        }
        known = next;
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
