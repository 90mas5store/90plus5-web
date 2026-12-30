import { describe, expect, it } from 'vitest';
import { featuredAlerts, type FeaturedProduct } from '@/lib/products/editor/featuredAlerts';
import { EMPTY_DRAFT, EMPTY_FORM } from '@/lib/products/editor/productDraft';
import type { AdminProductFormData, AdminVariant } from '@/types/adminProduct';

const TEAMS = [{ id: 'rm', name: 'Real Madrid' }, { id: 'fcb', name: 'Barcelona' }];
const BRANDS = [{ id: 'nike', name: 'Nike' }];
const VARIANT = { tempId: 'v', active: true } as AdminVariant;

const product = (id: string, name: string, team_id: string | null, extra: Partial<FeaturedProduct> = {}): FeaturedProduct => ({
    id, name, team_id, sort_order: 0, active: true, brand_id: null, season: 'S1', model_group: null,
    teams: TEAMS.find((team) => team.id === team_id) ?? null, ...extra,
});
const FEATURED = [
    product('1', 'Local', 'rm'),
    product('2', 'Local', 'fcb'),
    product('3', 'Y-3 Bring Back | Manga Larga', 'rm'),
    product('4', 'Retro', null),
];

const check = (form: Partial<AdminProductFormData>, { featured = FEATURED, productId = undefined as string | undefined, variants = [VARIANT] } = {}) =>
    featuredAlerts({
        productId, featured, teams: TEAMS, brands: BRANDS,
        draft: { ...EMPTY_DRAFT, variants, formData: { ...EMPTY_FORM, name: 'Visita', image_url: 'x', season: 'S1', featured: true, sort_order: 9, ...form } },
    });

describe('avisos al destacar', () => {
    it('no dice nada si no es destacado o si no hay nada que revisar', () => {
        expect(check({ featured: false, active: false, team_id: 'rm' })).toEqual([]);
        expect(check({ team_id: 'otro' })).toEqual([]);
        expect(check({})).toEqual([]);
    });

    it('avisa si no se va a ver o no se puede comprar', () => {
        expect(check({ active: false, image_url: '' }, { variants: [{ ...VARIANT, active: false }] })).toHaveLength(3);
    });

    it('cuenta las del mismo equipo en el puesto en que van a quedar', () => {
        expect(check({ team_id: 'rm', sort_order: 9 })).toEqual(['Ya hay 2 de Real Madrid: puestos 1 y 3.']);
        expect(check({ team_id: 'rm', sort_order: 1 })).toEqual([
            'Ya hay 2 de Real Madrid: puestos 1 y 4.',
            'Queda junto a otro de Real Madrid. En otro puesto la fila se ve más variada.',
        ]);
    });

    it('no se compara consigo mismo', () => {
        expect(check({ name: 'Local', team_id: 'fcb', sort_order: 1 }, { productId: '2' })).toEqual([]);
    });

    it('reconoce la misma camisa con otra manga o en otro color', () => {
        expect(check({ name: 'Y-3 Bring Back - Manga Corta', team_id: 'rm' })[0]).toBe(
            'Parece repetido: «Real Madrid · Y-3 Bring Back | Manga Larga» ya está en el puesto 3.'
        );
        const shoes = [product('t', 'Modelo rojo', null, { brand_id: 'nike', model_group: 'nike-modelo' })];
        expect(check({ name: 'Modelo azul', brand_id: 'nike', model_group: 'nike-modelo' }, { featured: shoes })[0]).toContain('Parece repetido');
    });

    it('el mismo nombre en otro equipo o temporada no es repetido', () => {
        expect(check({ name: 'Local', team_id: 'rm', season: 'S2' }).join()).not.toContain('repetido');
        expect(check({ name: 'Retro', team_id: 'fcb' }).join()).not.toContain('repetido');
    });

    it('un destacado oculto no cuenta, y no separa a dos del mismo equipo', () => {
        const featured = [product('1', 'Local', 'rm'), product('2', 'Local', 'fcb', { active: false })];
        expect(check({ team_id: 'fcb' }, { featured })).toEqual([]);
        expect(check({ team_id: 'rm' }, { featured })).toHaveLength(2);
    });
});
