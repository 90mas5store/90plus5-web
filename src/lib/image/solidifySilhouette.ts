/**
 * Sella agujeros interiores semi-transparentes (ej. tela blanca, franjas o escudos claros)
 * sobre un recorte generado por la red neuronal, preservando el contorno exterior intacto.
 */
export function solidifySilhouetteOnImageData(
    origData: ImageData,
    cutoutData: ImageData,
    options: { alphaThreshold?: number; closingRadius?: number } = {}
): ImageData {
    const w = cutoutData.width;
    const h = cutoutData.height;
    const n = w * h;
    const thresh = options.alphaThreshold ?? 22;
    const radius = options.closingRadius ?? 2;

    const srcCut = cutoutData.data;
    const srcOrig = origData.data;

    // 1. Barrera inicial de píxeles con señal de prenda
    const rawBar = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
        if (srcCut[i * 4 + 3] >= thresh) {
            rawBar[i] = 1;
        }
    }

    // 2. Dilatación separable por `radius` para cerrar micro-cortes de 1-2px en bordes claros
    let dil: Uint8Array = rawBar;
    if (radius > 0) {
        const dilH = new Uint8Array(n);
        for (let y = 0; y < h; y++) {
            const row = y * w;
            let run = 0;
            for (let x = 0; x < w; x++) {
                if (rawBar[row + x]) run = radius + 1;
                if (run > 0) {
                    dilH[row + x] = 1;
                    run--;
                }
            }
            run = 0;
            for (let x = w - 1; x >= 0; x--) {
                if (rawBar[row + x]) run = radius + 1;
                if (run > 0) {
                    dilH[row + x] = 1;
                    run--;
                }
            }
        }
        const dilV = new Uint8Array(n);
        for (let x = 0; x < w; x++) {
            let run = 0;
            for (let y = 0; y < h; y++) {
                if (dilH[y * w + x]) run = radius + 1;
                if (run > 0) {
                    dilV[y * w + x] = 1;
                    run--;
                }
            }
            run = 0;
            for (let y = h - 1; y >= 0; y--) {
                if (dilH[y * w + x]) run = radius + 1;
                if (run > 0) {
                    dilV[y * w + x] = 1;
                    run--;
                }
            }
        }
        dil = dilV;
    }

    // 3. BFS desde los 4 bordes para identificar el fondo exterior real
    const ext = new Uint8Array(n);
    const queue = new Int32Array(n);
    let head = 0;
    let tail = 0;
    const push = (i: number) => {
        if (!ext[i] && !dil[i]) {
            ext[i] = 1;
            queue[tail++] = i;
        }
    };

    for (let x = 0; x < w; x++) {
        push(x);
        push((h - 1) * w + x);
    }
    for (let y = 0; y < h; y++) {
        push(y * w);
        push(y * w + (w - 1));
    }

    while (head < tail) {
        const cur = queue[head++];
        const x = cur % w;
        const y = (cur - x) / w;
        if (x > 0) push(cur - 1);
        if (x < w - 1) push(cur + 1);
        if (y > 0) push(cur - w);
        if (y < h - 1) push(cur + w);
    }

    // 4. Reclamamos el margen exterior de `radius` píxeles (sin invadir el interior encerrado)
    if (radius > 0) {
        let frontier: number[] = [];
        for (let i = 0; i < n; i++) {
            if (ext[i]) frontier.push(i);
        }
        for (let step = 0; step < radius; step++) {
            const next: number[] = [];
            for (let k = 0; k < frontier.length; k++) {
                const cur = frontier[k];
                const x = cur % w;
                const y = (cur - x) / w;
                if (x > 0 && !ext[cur - 1] && !rawBar[cur - 1]) {
                    ext[cur - 1] = 1;
                    next.push(cur - 1);
                }
                if (x < w - 1 && !ext[cur + 1] && !rawBar[cur + 1]) {
                    ext[cur + 1] = 1;
                    next.push(cur + 1);
                }
                if (y > 0 && !ext[cur - w] && !rawBar[cur - w]) {
                    ext[cur - w] = 1;
                    next.push(cur - w);
                }
                if (y < h - 1 && !ext[cur + w] && !rawBar[cur + w]) {
                    ext[cur + w] = 1;
                    next.push(cur + w);
                }
            }
            frontier = next;
        }
    }

    // 5. Reconstruir salida: interior sólido con RGB original, bordes suaves de la IA, exterior limpio
    const out = new ImageData(w, h);
    const dst = out.data;

    for (let y = 0; y < h; y++) {
        const row = y * w;
        for (let x = 0; x < w; x++) {
            const i = row + x;
            const p = i * 4;
            const aiAlpha = srcCut[p + 3];

            if (ext[i]) {
                if (aiAlpha < 14) {
                    dst[p] = 0;
                    dst[p + 1] = 0;
                    dst[p + 2] = 0;
                    dst[p + 3] = 0;
                } else {
                    dst[p] = srcOrig[p];
                    dst[p + 1] = srcOrig[p + 1];
                    dst[p + 2] = srcOrig[p + 2];
                    dst[p + 3] = aiAlpha;
                }
            } else {
                const nearExt =
                    (x > 0 && ext[i - 1]) ||
                    (x < w - 1 && ext[i + 1]) ||
                    (y > 0 && ext[i - w]) ||
                    (y < h - 1 && ext[i + w]);

                dst[p] = srcOrig[p];
                dst[p + 1] = srcOrig[p + 1];
                dst[p + 2] = srcOrig[p + 2];
                dst[p + 3] = nearExt ? Math.max(aiAlpha, aiAlpha >= 140 ? 255 : aiAlpha) : 255;
            }
        }
    }

    return out;
}
