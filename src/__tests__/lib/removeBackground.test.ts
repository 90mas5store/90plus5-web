// @vitest-environment node
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PHOTO_FRAME } from '@/lib/config/productPhoto';
import { removePhotoBackground } from '@/lib/images/removeBackground.server';
import { smoothCutout } from '@/lib/images/outline';
import { findGarment, frameGarment, moveWith } from '@/lib/images/photoFrame';

const svg = (width: number, height: number, body: string) =>
    sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${body}</svg>`)).png().toBuffer();

/** Foto de 400×500 sobre un fondo que no es liso: camisa blanca con escudo azul. */
const SHIRT = (color: string, x = 100) => `<rect x="${x}" y="100" width="200" height="300" fill="${color}"/><rect x="${x + 120}" y="150" width="40" height="40" fill="#0033aa"/>`;
const BUSY = Array.from({ length: 10 }, (_, i) => `<rect x="${i * 40}" width="20" height="500" fill="#557"/>`).join('');
const photo = () => svg(400, 500, `<rect width="400" height="500" fill="#ccc"/>${BUSY}${SHIRT('#ffffff')}`);
/** La IA recibe la foto cuadrada (500×500, 50 px más a cada lado) y responde al doble de tamaño. */
const answer = (color: string, shift = 0) =>
    svg(500, 500, SHIRT(color, 150 + shift)).then((image) => sharp(image).resize(1000, 1000).png().toBuffer());

const fetchMock = vi.fn();
const reply = (image: Buffer) => fetchMock.mockResolvedValue(Response.json({
    steps: [{ type: 'thought' }, { type: 'model_output', content: [{ type: 'image', data: image.toString('base64') }] }],
}));
const pixel = async (image: Buffer, x: number, y: number) => {
    const { data, info } = await sharp(image).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    return [...data.subarray((y * info.width + x) * 4, (y * info.width + x) * 4 + 4)];
};

beforeEach(() => {
    vi.stubEnv('GEMINI_API_KEY', 'clave-de-prueba');
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); fetchMock.mockReset(); });

describe('fondo liso: se recorta gratis, sin llamar a la IA', () => {
    const cut = async (background: string, garment: string) => {
        const result = await removePhotoBackground(await svg(400, 500, `${background}${garment}`));
        expect(fetchMock).not.toHaveBeenCalled();
        return result.image;
    };

    it('conserva la tela blanca encerrada y borra el fondo blanco', async () => {
        const image = await cut('<rect width="400" height="500" fill="#fff"/>', '<rect x="100" y="100" width="200" height="300" fill="#c00"/><rect x="170" y="200" width="60" height="60" fill="#fff"/>');
        expect((await pixel(image, 20, 20))[3]).toBe(0);
        expect((await pixel(image, 200, 230))[3]).toBe(255);
        expect((await pixel(image, 130, 300))[3]).toBe(255);
    });

    it('sigue un degradado suave y borra el hueco entre la manga y el cuerpo', async () => {
        const gradient = '<defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#f4f4f4"/><stop offset="1" stop-color="#d2d2d2"/></linearGradient></defs><rect width="400" height="500" fill="url(#g)"/>';
        const image = await cut(gradient, '<path d="M60 100h280v200h-60v-150h-3v250h-150v-250h-3v150h-64z" fill="#036"/>');
        expect((await pixel(image, 20, 480))[3]).toBe(0);
        expect((await pixel(image, 200, 300))[3]).toBe(255);
        expect((await pixel(image, 278, 250))[3]).toBeLessThan(128);
    });

    it('una camisa casi del color del fondo no se recorta a medias: pasa a la IA', async () => {
        vi.stubEnv('GEMINI_API_KEY', '');
        const faint = '<rect width="400" height="500" fill="#fff"/><rect x="100" y="100" width="200" height="300" fill="#fafafa"/>';
        await expect(removePhotoBackground(await svg(400, 500, faint))).rejects.toThrow(/no es liso/);
    });
});

describe('fondo difícil: Nano Banana', () => {
    it('en el recorte gratuito nunca llama a la IA', async () => {
        await expect(removePhotoBackground(await photo(), { freeOnly: true })).rejects.toMatchObject({ status: 422 });
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('usa la silueta de la IA con los colores de la foto real, en las mismas medidas', async () => {
        reply(await answer('#f0f0e6'));
        const { image, source } = await removePhotoBackground(await photo());
        expect(source).toBe('photo');
        expect(await sharp(image).metadata()).toMatchObject({ width: 400, height: 500, format: 'webp', hasAlpha: true });
        expect((await pixel(image, 20, 20))[3]).toBe(0);
        const [r, g, b, alpha] = await pixel(image, 150, 300);
        expect(alpha).toBe(255);
        expect(Math.min(r, g, b)).toBeGreaterThan(250);
    });

    it('avisa cuando la IA movió la prenda, y no mezcla el fondo de la foto', async () => {
        reply(await answer('#ffffff', 40));
        const { image, source } = await removePhotoBackground(await photo());
        expect(source).toBe('redrawn');
        expect(Math.min(...(await pixel(image, 325, 300)))).toBeGreaterThan(250);
    });

    it('pide transparencia y que Google no guarde la foto', async () => {
        reply(await answer('#ffffff'));
        await removePhotoBackground(await photo());
        const [, init] = fetchMock.mock.calls[0];
        const sent = JSON.parse(init.body);
        expect(sent).toMatchObject({ store: false, response_format: { background: 'transparent', mime_type: 'image/png', aspect_ratio: '1:1' } });
        const square = await sharp(Buffer.from(sent.input[1].data, 'base64')).metadata();
        expect([square.width, square.height]).toEqual([500, 500]);
    });

    it('explica los fallos sin gastar otra petición', async () => {
        const error = (status: number, message: string) => fetchMock.mockResolvedValue(Response.json({ error: { message } }, { status }));
        error(429, 'Rate limit exceeded (limit: 0 requests per day on Free Tier)');
        await expect(removePhotoBackground(await photo())).rejects.toThrow(/facturación/);
        error(429, 'Rate limit exceeded');
        await expect(removePhotoBackground(await photo())).rejects.toThrow(/minuto/);
        fetchMock.mockResolvedValue(Response.json({ steps: [] }));
        await expect(removePhotoBackground(await photo())).rejects.toThrow(/no devolvió/);
        reply(await photo());
        await expect(removePhotoBackground(await photo())).rejects.toThrow(/separar/);
        expect(fetchMock).toHaveBeenCalledTimes(4);
        vi.stubEnv('GEMINI_API_KEY', '');
        await expect(removePhotoBackground(await photo())).rejects.toThrow(/pincel/);
        expect(fetchMock).toHaveBeenCalledTimes(4);
    });
});

describe('tamaño uniforme', () => {
    const measure = async (width: number, height: number, body: string) => {
        const { data, info } = await sharp(await svg(width, height, body)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
        return findGarment({ data, width: info.width, height: info.height });
    };

    it('encuentra la prenda sin contar manchas sueltas, y no mide fotos con fondo', async () => {
        expect(await measure(400, 500, '<rect x="100" y="120" width="200" height="260" fill="#c00"/><rect x="5" y="5" width="1" height="1" fill="#000"/>'))
            .toEqual({ x: 100, y: 120, width: 200, height: 260 });
        expect(await measure(400, 500, '<rect width="400" height="500" fill="#fff"/>')).toBeNull();
        expect(await measure(400, 500, '')).toBeNull();
    });

    it('prendas de fotos distintas terminan iguales y centradas', () => {
        const small = frameGarment({ x: 10, y: 20, width: 200, height: 260 });
        const large = frameGarment({ x: 300, y: 0, width: 1000, height: 1300 });
        expect(small.width).toBeCloseTo(large.width);
        expect(small.height).toBeLessThanOrEqual(PHOTO_FRAME.height * PHOTO_FRAME.maxHeightRatio + 0.01);
        expect(small.x * 2 + small.width).toBeCloseTo(PHOTO_FRAME.width);
        expect(small.y * 2 + small.height).toBeCloseTo(PHOTO_FRAME.height);
    });

    it('la foto original sigue alineada con el recorte después de moverlo', () => {
        const garment = { x: 100, y: 100, width: 200, height: 300 };
        const target = frameGarment(garment);
        const original = moveWith({ x: 0, y: 0, width: 400, height: 500 }, garment, target);
        expect(original.x + (garment.x * original.width) / 400).toBeCloseTo(target.x);
        expect(original.y + ((garment.y + garment.height) * original.height) / 500).toBeCloseTo(target.y + target.height);
    });
});

it('suavizar borde quita los dientes y puntitos sin mover el contorno', () => {
    const side = 400;
    const rgba = new Uint8Array(side * side * 4);
    const set = (x: number, y: number) => rgba.set([250, 250, 250, 255], (y * side + x) * 4);
    for (let y = 100; y < 300; y++) for (let x = 100; x < 300; x++) set(x, y);
    // Ribete rojo pegado al contorno
    for (let y = 100; y < 300; y++) for (let x = 294; x < 300; x++) rgba.set([200, 0, 0, 255], (y * side + x) * 4);
    for (let y = 120; y < 280; y += 20) { set(300, y); set(301, y); set(302, y); set(99, y); }

    const smooth = smoothCutout(rgba, side, side);
    const alpha = (x: number, y: number) => smooth[(y * side + x) * 4 + 3];
    for (let y = 120; y < 280; y++) {
        expect(alpha(301, y)).toBe(0);
        expect(alpha(297, y)).toBe(255);
        expect([...smooth.slice((y * side + 296) * 4, (y * side + 296) * 4 + 3)]).toEqual([200, 0, 0]);
        expect(smooth[(y * side + 290) * 4]).toBe(250);
    }
});
