import { describe, expect, it } from 'vitest';
import { addRecipients, parseEmails, recipientsToSend } from '@/lib/communications/audience';
import { filterCatalog, hasFilters, UNISEX, type CatalogProduct } from '@/lib/products/editor/catalogList';
import { DEFAULT_VIEW } from '@/lib/products/editor/catalogView';

const product = (id: string, data: Partial<CatalogProduct> = {}) =>
    ({ id, name: id, team: null, brand: null, categoryId: null, leagueId: null, season: null, gender: null, active: true, featured: false, sortOrder: 0, ...data }) as CatalogProduct;
const PRODUCTS = [product('Local', { team: 'América', featured: true, sortOrder: 2 }), product('Visita', { gender: 'woman', active: false }), product('Tercera', { featured: true, sortOrder: 1 })];
const ids = (view: Partial<typeof DEFAULT_VIEW>) => filterCatalog(PRODUCTS, { ...DEFAULT_VIEW, ...view }).map(({ id }) => id);

describe('lista de productos del panel', () => {
    it('busca sin importar tildes y encuentra los unisex', () => {
        expect(ids({ search: 'america' })).toEqual(['Local']);
        expect(ids({ gender: UNISEX })).toEqual(['Local', 'Tercera']);
        expect(ids({ status: 'inactive' })).toEqual(['Visita']);
        expect(hasFilters(DEFAULT_VIEW)).toBe(false);
    });

    it('muestra los destacados en el orden de la tienda', () => {
        expect(ids({ status: 'featured' })).toEqual(['Tercera', 'Local']);
    });
});

describe('a quién le llega un correo', () => {
    const twice = [
        { email: 'Ana@ejemplo.com', name: 'Ana', orderId: '1' },
        { email: 'ana@ejemplo.com', name: 'Ana', orderId: '2' },
    ];

    it('un aviso va por pedido y una promoción, una vez por persona', () => {
        const selected = addRecipients([], twice);
        expect(recipientsToSend(selected, 'transactional')).toHaveLength(2);
        expect(recipientsToSend(selected, 'marketing')).toEqual([{ email: 'ana@ejemplo.com', name: 'Ana', orderId: null }]);
    });

    it('avisa cuáles correos están mal escritos', () => {
        const { recipients, invalid } = parseEmails('Ana <ana@ejemplo.com>, luis@ejemplo\npepe@ejemplo.com');
        expect(recipients.map(({ email }) => email)).toEqual(['ana@ejemplo.com', 'pepe@ejemplo.com']);
        expect(invalid).toEqual(['luis@ejemplo']);
    });
});
