import sharp, { type OutputInfo, type Sharp } from 'sharp';
import { CUTOUT_MAX_SIDE, CUTOUT_NOT_PLAIN_STATUS, NANO_BANANA, type CutoutSource } from '@/lib/config/productPhoto';
import { EMPTY_ALPHA } from './photoFrame';
import { cutPlainBackground } from './plainBackground';

/** Error con un mensaje que se le puede mostrar al dueño de la tienda. */
export class CutoutError extends Error {
    constructor(message: string, readonly status: number) {
        super(message);
        this.name = 'CutoutError';
    }
}

const NEEDS_AI = 'El fondo de esta foto no es liso, así que hace falta Nano Banana, que requiere facturación activa en Google. Podés borrarlo a mano con el pincel o usar una foto con fondo liso.';

const NOT_PLAIN = 'El fondo no es liso o se parece demasiado a la prenda.';

const PROMPT = `Remove the background from this product photo.
Keep only the garment or product, exactly as photographed: same position, scale, framing, colors, crests, logos, lettering and fabric texture. Do not redraw, move, crop, straighten or restyle anything.
Everything that is not the product must be fully transparent, including cast shadows, hangers, mannequins, people and props.
White or light fabric is part of the product and must stay fully opaque.`;

/** Desde aquí un pixel es prenda sólida. */
const SOLID_ALPHA = 240;
/** Tamaño al que se comparan la foto y el resultado: suficiente para notar un desplazamiento, sin ver la textura. */
const COMPARE_SIDE = 384;
/** Diferencia de color (0 a 255) desde la que un punto ya no coincide, y parte de la prenda que puede no coincidir. */
const COLOR_GAP = 48;
const MAX_MISMATCH = 0.02;

interface InteractionResponse {
    steps?: { type?: string; content?: { type?: string; data?: string }[] }[];
    error?: { message?: string };
}

function explain(status: number, message: string): CutoutError {
    if (status === 429 && /free tier/i.test(message)) {
        return new CutoutError(NEEDS_AI, 402);
    }
    if (status === 429) return new CutoutError('Se llegó al límite de uso de Nano Banana. Esperá un minuto y probá de nuevo.', 429);
    if (status === 401 || status === 403 || /api key/i.test(message)) {
        return new CutoutError('La clave GEMINI_API_KEY no es válida o no tiene permiso.', 502);
    }
    return new CutoutError('Nano Banana no pudo procesar la foto. Probá de nuevo.', 502);
}

async function askNanoBanana(photo: Buffer, signal?: AbortSignal): Promise<Buffer> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new CutoutError(NEEDS_AI, 503);

    const timeout = AbortSignal.timeout(NANO_BANANA.timeoutMs);
    let body: InteractionResponse | null;
    let response: Response;
    try {
        response = await fetch(NANO_BANANA.endpoint, {
            method: 'POST',
            cache: 'no-store',
            signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
            headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json', 'Api-Revision': NANO_BANANA.apiRevision },
            body: JSON.stringify({
                model: NANO_BANANA.model,
                store: false,
                input: [
                    { type: 'text', text: PROMPT },
                    { type: 'image', mime_type: 'image/jpeg', data: photo.toString('base64') },
                ],
                response_format: {
                    type: 'image',
                    mime_type: 'image/png',
                    background: 'transparent',
                    aspect_ratio: '1:1',
                    image_size: NANO_BANANA.imageSize,
                },
                generation_config: { thinking_level: NANO_BANANA.thinkingLevel },
            }),
        });
        body = await response.json().catch(() => null);
    } catch (error) {
        if (timeout.aborted) throw new CutoutError('Nano Banana tardó demasiado. Probá de nuevo.', 504);
        throw error;
    }

    if (!response.ok) {
        const message = body?.error?.message ?? '';
        console.error('[nanoBanana]', response.status, message);
        throw explain(response.status, message);
    }
    const image = body?.steps
        ?.filter((step) => step.type === 'model_output')
        .flatMap((step) => step.content ?? [])
        .find((part) => part.type === 'image' && part.data);
    if (!image?.data) throw new CutoutError('Nano Banana no devolvió una imagen para esta foto. Probá con otra.', 502);
    return Buffer.from(image.data, 'base64');
}

/** ¿La prenda del resultado está en el mismo lugar que en la foto? */
async function isAligned(photo: Buffer, cutout: Buffer, side: number): Promise<boolean> {
    const small = (data: Buffer, channels: 3 | 4) =>
        sharp(data, { raw: { width: side, height: side, channels } }).resize(COMPARE_SIDE, COMPARE_SIDE).raw().toBuffer();
    const [before, after] = await Promise.all([small(photo, 3), small(cutout, 4)]);
    let garment = 0;
    let mismatch = 0;
    for (let i = 0; i < COMPARE_SIDE * COMPARE_SIDE; i++) {
        if (after[i * 4 + 3] < SOLID_ALPHA) continue;
        garment++;
        const gap = Math.max(...[0, 1, 2].map((channel) => Math.abs(before[i * 3 + channel] - after[i * 4 + channel])));
        if (gap > COLOR_GAP) mismatch++;
    }
    return garment > 0 && mismatch / garment <= MAX_MISMATCH;
}

export interface CutoutResult { image: Buffer; source: CutoutSource }

const toWebp = (rgba: Sharp) => rgba.webp({ quality: 92, alphaQuality: 100 }).toBuffer();

/**
 * Quita el fondo y devuelve la prenda en WebP con transparencia, con las mismas medidas de la foto.
 *
 * Si el fondo es liso se recorta aquí mismo, gratis. Si no, se le pide a Nano Banana,
 * salvo con `freeOnly`, que nunca gasta.
 * La IA solo decide qué es fondo: los pixeles de la prenda salen de la foto real, para que
 * escudos, letras y colores sean los del producto. Si la IA movió la prenda, su silueta no
 * sirve sobre la foto y se devuelve su versión, marcada como 'redrawn'.
 */
export async function removePhotoBackground(
    input: Buffer,
    { signal, freeOnly = false }: { signal?: AbortSignal; freeOnly?: boolean } = {}
): Promise<CutoutResult> {
    let photo: { data: Buffer; info: OutputInfo };
    try {
        photo = await sharp(input).rotate().flatten({ background: '#ffffff' }).toColourspace('srgb')
            .resize({ width: CUTOUT_MAX_SIDE, height: CUTOUT_MAX_SIDE, fit: 'inside', withoutEnlargement: true })
            .removeAlpha().raw().toBuffer({ resolveWithObject: true });
    } catch {
        throw new CutoutError('No se pudo leer la foto.', 400);
    }
    const { width, height } = photo.info;

    const plain = cutPlainBackground(photo.data, width, height);
    if (plain) return { image: await toWebp(sharp(plain, { raw: { width, height, channels: 4 } })), source: 'photo' };
    if (freeOnly) throw new CutoutError(NOT_PLAIN, CUTOUT_NOT_PLAIN_STATUS);

    const side = Math.max(width, height);
    const left = Math.floor((side - width) / 2);
    const top = Math.floor((side - height) / 2);

    // Se envía cuadrada, repitiendo el borde, para que la respuesta se pueda superponer sin deformarse
    const square = await sharp(photo.data, { raw: { width, height, channels: 3 } })
        .extend({ left, top, right: side - width - left, bottom: side - height - top, extendWith: 'copy' })
        .raw().toBuffer();
    const answer = await askNanoBanana(await sharp(square, { raw: { width: side, height: side, channels: 3 } }).jpeg({ quality: 93 }).toBuffer(), signal);

    const cutout = await sharp(answer).toColourspace('srgb').ensureAlpha().resize(side, side, { fit: 'fill' }).raw().toBuffer();
    let empty = 0;
    for (let i = 3; i < cutout.length; i += 4) {
        if (cutout[i] < EMPTY_ALPHA) { cutout[i] = 0; empty++; }
        else if (cutout[i] >= SOLID_ALPHA) cutout[i] = 255;
    }
    if (empty === 0 || empty === side * side) {
        throw new CutoutError('Nano Banana no logró separar la prenda del fondo. Probá de nuevo.', 502);
    }

    const source: CutoutSource = (await isAligned(square, cutout, side)) ? 'photo' : 'redrawn';
    if (source === 'photo') {
        // En el contorno se conserva el color de la IA: el de la foto trae mezclado el fondo y dejaría un halo
        const alpha = await sharp(cutout, { raw: { width: side, height: side, channels: 4 } }).extractChannel(3).blur(1.2).raw().toBuffer();
        for (let i = 0; i < side * side; i++) {
            if (alpha[i] < 254) continue;
            for (let channel = 0; channel < 3; channel++) cutout[i * 4 + channel] = square[i * 3 + channel];
        }
    }

    const image = await toWebp(sharp(cutout, { raw: { width: side, height: side, channels: 4 } }).extract({ left, top, width, height }));
    return { image, source };
}
