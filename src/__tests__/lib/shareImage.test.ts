// @vitest-environment node
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { SITE_URL } from '@/lib/config/site';
import { shareImageUrl } from '@/lib/images/shareImage';
import { toShareJpeg } from '@/lib/images/shareImage.server';
import { buildMetadata } from '@/lib/seo/buildMetadata';

const STORE = 'https://x.supabase.co/storage/v1/object/public/products';

describe('shareImageUrl', () => {
    it('pasa las fotos del catálogo a nuestro dominio, en JPEG', () => {
        expect(shareImageUrl(`${STORE}/1-a.png`)).toBe(`${SITE_URL}/fotos/1-a.png.jpg`);
        expect(shareImageUrl(`${STORE}/banners/b.webp`)).toBe(`${SITE_URL}/fotos/banners/b.webp.jpg`);
    });

    it('no toca lo que no es una foto del catálogo', () => {
        for (const url of [`${STORE}/logo.svg`, `${STORE}/payment-proofs/a.png`, '/og-image.jpg', 'https://otro.com/a.png']) {
            expect(shareImageUrl(url)).toBe(url);
        }
    });

    it('la usa la imagen al compartir una página', () => {
        const { openGraph } = buildMetadata({ title: 'Local', description: 'x', path: '/producto/a', images: [`${STORE}/1-a.png`] });
        expect(openGraph?.images).toMatchObject([{ url: `${SITE_URL}/fotos/1-a.png.jpg` }]);
    });
});

describe('toShareJpeg', () => {
    it('achica a 1200 px y pone fondo blanco donde no había', async () => {
        const clear = await sharp({ create: { width: 1600, height: 2000, channels: 4, background: '#00000000' } }).png().toBuffer();
        const image = sharp(await toShareJpeg(clear));
        expect(await image.metadata()).toMatchObject({ format: 'jpeg', width: 1200, height: 1500 });
        expect((await image.raw().toBuffer())[0]).toBeGreaterThan(250);
    });
});
