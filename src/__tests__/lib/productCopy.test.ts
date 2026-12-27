import { describe, it, expect } from 'vitest';
import { buildProductDescription, buildProductSeoName, type ProductCopyInput } from '@/lib/seo/productCopy';
import { INITIAL_ORDER_POLICY as policy } from '@/lib/config/orderPolicy';

const base: ProductCopyInput = {
    name: 'Local',
    season: '2026/27',
    allows_customization: true,
    teams: { name: 'CD Olimpia' },
    brands: { name: 'Marca X' },
    categories: { name: 'Futbol', slug: 'Futbol' },
    variants: [
        { version: 'Player', price: 1199, active: true },
        { version: 'Fan', price: 999, active: false },
    ],
};

describe('textos de producto para buscadores', () => {
    it.each([
        [{}, 'Camisa CD Olimpia Local 2026/27'],
        [{ name: 'Edición Especial | 110 Aniversario', season: null }, 'Camisa CD Olimpia Edición Especial 110 Aniversario'],
        [{ name: 'Visitante', gender: 'woman' }, 'Camisa CD Olimpia Visitante Femenina 2026/27'],
        [{ name: 'Local - Femenina', gender: 'woman', season: null }, 'Camisa CD Olimpia Local - Femenina'],
        [{ name: 'Camiseta 2025', season: null }, 'CD Olimpia Camiseta 2025'],
        [{ name: 'Gorra', season: null }, 'CD Olimpia Gorra'],
        [{ name: 'Modelo 6', season: null, categories: { name: 'Tenis' } }, 'CD Olimpia Modelo 6'],
    ])('nombre %#: dice qué prenda es, sin repetir', (change, expected) => {
        expect(buildProductSeoName({ ...base, ...change })).toBe(expected);
    });

    it('describe con versiones y precios activos, y respeta el texto del admin', () => {
        const text = buildProductDescription(base, policy);
        expect(text).toContain('en versión jugador, desde L 1,199.');
        expect(text).not.toContain('aficionado');
        expect(buildProductDescription({ ...base, description: 'Texto propio' }, policy)).toBe('Texto propio');
    });
});
