import { describe, it, expect } from 'vitest';
import {
    getOptimizedImageUrl,
    isVariantEligible,
    parseStoragePublicUrl,
    pickVariantWidth,
    variantPathFor,
    VARIANT_WIDTHS,
} from '@/lib/images/variants';
import imageLoader from '@/lib/images/imageLoader';

const ORIGIN = 'https://proj.supabase.co';
const photo = `${ORIGIN}/storage/v1/object/public/products/1790341353537-abc.jpeg`;

describe('versiones optimizadas de imágenes', () => {
    it('descompone una URL pública de Storage', () => {
        expect(parseStoragePublicUrl(`${photo}?t=1`)).toEqual({
            origin: ORIGIN,
            bucket: 'products',
            path: '1790341353537-abc.jpeg',
        });
        expect(parseStoragePublicUrl('/heroes/home.jpg')).toBeNull();
    });

    it('solo optimiza fotos raster del bucket público', () => {
        expect(isVariantEligible('products', 'a.jpeg')).toBe(true);
        expect(isVariantEligible('products', 'banners/b.png')).toBe(true);
        expect(isVariantEligible('products', 'logo.svg')).toBe(false);
        expect(isVariantEligible('products', 'banners/video.mp4')).toBe(false);
        expect(isVariantEligible('products', 'payment-proofs/x/1.jpg')).toBe(false);
        expect(isVariantEligible('products', 'variants/w640/a.webp')).toBe(false);
        expect(isVariantEligible('otro-bucket', 'a.jpeg')).toBe(false);
    });

    it('arma la ruta de cada versión conservando carpetas', () => {
        expect(variantPathFor('banners/b.png', 640)).toBe('variants/w640/banners/b.webp');
    });

    it('elige el ancho más chico que cubre lo pedido', () => {
        expect(pickVariantWidth(64)).toBe(256);
        expect(pickVariantWidth(256)).toBe(256);
        expect(pickVariantWidth(828)).toBe(1080);
        expect(pickVariantWidth(3840)).toBe(VARIANT_WIDTHS[VARIANT_WIDTHS.length - 1]);
    });

    it('el cargador apunta a la versión y deja intacto lo no elegible', () => {
        expect(imageLoader({ src: photo, width: 640 })).toBe(
            `${ORIGIN}/storage/v1/object/public/products/variants/w640/1790341353537-abc.webp`
        );
        expect(getOptimizedImageUrl('/logos/ligas/UCL.svg', 640)).toBe('/logos/ligas/UCL.svg');
        expect(getOptimizedImageUrl('https://a.espncdn.com/x.png', 640)).toBe('https://a.espncdn.com/x.png');
    });
});
