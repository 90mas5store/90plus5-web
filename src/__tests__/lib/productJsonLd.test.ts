import { describe, it, expect } from 'vitest';
import { buildProductJsonLd, type JsonLdProductInput } from '@/lib/seo/productJsonLd';
import { INITIAL_ORDER_POLICY as policy } from '@/lib/config/orderPolicy';

const variants = [
    { version: 'Jugador', price: 1200, original_price: null, active_original_price: null, active: true },
];

const product: JsonLdProductInput = {
    id: 'p1',
    name: 'Local',
    slug: 'motagua-local',
    description: null,
    image_url: null,
    teams: { name: 'Motagua', logo_url: '' },
    brands: { name: 'Marca X', slug: 'marca-x' },
    categories: { name: 'Futbol' },
    product_images: null,
    product_variants: variants,
    variants,
};

describe('buildProductJsonLd', () => {
    it('no declara fabricante y conserva nombre y precio', () => {
        const jsonLd = buildProductJsonLd(product, product.slug, policy);
        expect(jsonLd).not.toHaveProperty('brand');
        expect(jsonLd.name).toBe('Camisa Motagua Local');
        expect(jsonLd.offers).toMatchObject({ price: 1200 });
    });
});
