// @vitest-environment node
import sharp from 'sharp';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }));

import { cutoutUrl } from '@/lib/images/cutout';
import { cutOutShirt } from '@/lib/images/cutout.server';

const photo = (background: string, shapes: string) =>
    sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><rect width="400" height="500" fill="${background}"/>${shapes}</svg>`)).png().toBuffer();

const SHIRT = '<rect x="100" y="100" width="200" height="260" fill="#c00"/>';

describe('cutOutShirt', () => {
    it('quita el fondo blanco, conserva el blanco de adentro y recorta a la prenda', async () => {
        const result = await cutOutShirt(await photo('#fff', `${SHIRT}<rect x="170" y="200" width="60" height="60" fill="#fff"/>`));
        const { data, info } = await sharp(result!).raw().toBuffer({ resolveWithObject: true });
        expect(Math.abs(info.width - 200)).toBeLessThan(8);
        const center = (Math.round(130 * (info.height / 260)) * info.width + Math.round(info.width / 2)) * 4;
        expect(data[center + 3]).toBe(255);
        expect(data[center]).toBeGreaterThan(240);
    });

    it('descarta fondos de color, zapatos y recortes incompletos', async () => {
        expect(await cutOutShirt(await photo('#456', SHIRT))).toBeNull();
        expect(await cutOutShirt(await photo('#fff', '<rect x="50" y="200" width="300" height="90" fill="#111"/>'))).toBeNull();
        expect(await cutOutShirt(await photo('#fff', '<path d="M100 100h100v110h100v20H200v130H100z" fill="#c00"/>'))).toBeNull();
    });
});

describe('cutoutUrl', () => {
    it('solo acepta fotos del almacenamiento de la tienda', () => {
        const base = 'https://x.supabase.co/storage/v1/object/public';
        expect(cutoutUrl(`${base}/products/1-a.png`)).toBe('/recortes/1-a.png');
        expect(cutoutUrl(`${base}/products/payment-proofs/a.png`)).toBeNull();
        expect(cutoutUrl('/images/a.webp')).toBeNull();
    });
});
