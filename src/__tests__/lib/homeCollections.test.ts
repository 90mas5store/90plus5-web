import { describe, expect, it } from 'vitest';
import { bannerCopyRequestSchema, keepAllowedCopy } from '@/lib/ai/bannerCopy';
import { bannerHref } from '@/lib/hero/lockerRoom';
import { pickVaried } from '@/lib/products/variety';
import type { Product } from '@/lib/types';

const shirt = (id: string, team_id: string) => ({ id, team_id }) as Product;

describe('pickVaried', () => {
    const shirts = [shirt('a1', 'a'), shirt('a2', 'a'), shirt('a3', 'a'), shirt('b1', 'b')];

    it('alterna equipos y no pasa del máximo por equipo', () => {
        expect(pickVaried(shirts, 4).map(({ id }) => id)).toEqual(['a1', 'b1', 'a2']);
    });

    it('no repite lo que ya salió en otro grupo', () => {
        expect(pickVaried(shirts, 4, 2, new Set(['a1', 'b1'])).map(({ id }) => id)).toEqual(['a2', 'a3']);
    });
});

describe('bannerHref', () => {
    it('corrige enlaces sin barra y usa la colección si no hay enlace', () => {
        expect(bannerHref({ link_url: 'catalogo?liga=x', slug: 'y' })).toBe('/ligas/x');
        expect(bannerHref({ link_url: '', slug: 'y' })).toBe('/coleccion/y');
        expect(bannerHref({ link_url: '/catalogo', slug: undefined })).toBe('/catalogo');
    });
});

describe('textos con IA', () => {
    const copy = (title: string) => ({ title, subtitle: 'Las camisas de los que siguen vivos', badge: 'Europa' });

    it('descarta opciones que rompen las reglas de la tienda', () => {
        const options = ['Noches de Champions', 'Camisas oficiales', 'Champions 2026', 'Champions 26/27', 'Réplicas de lujo'].map(copy);
        expect(keepAllowedCopy(options).map(({ title }) => title)).toEqual(['Noches de Champions']);
    });

    it('pide contexto, título o camisas', () => {
        expect(bannerCopyRequestSchema.safeParse({ context: ' ', title: '', shirts: [] }).success).toBe(false);
        expect(bannerCopyRequestSchema.safeParse({ context: 'Final de Champions', title: '', shirts: [] }).success).toBe(true);
    });
});
