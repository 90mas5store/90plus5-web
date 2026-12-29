import { describe, expect, it } from 'vitest';
import { dayLabel, groupActivity, groupTimes, groupTitle, toEntry, type AdminLogRow } from '@/lib/audit/activity';
import { ADMIN_LOG, ADMIN_LOG_AREAS } from '@/lib/config/adminLog';
import { productChanges, toSnapshot } from '@/lib/products/editor/productChanges';

const log = (action: string, details: Record<string, unknown> = {}, created_at = '2026-03-10T18:00:00Z', id = Math.random().toString()): AdminLogRow => ({
    id, admin_email: 'admin@example.com', action, details, created_at,
});

describe('registro de actividad', () => {
    it('cada acción está en un solo filtro', () => {
        expect(ADMIN_LOG_AREAS.flatMap(({ actions }) => [...actions]).sort()).toEqual(Object.values(ADMIN_LOG).sort());
    });

    it('lee los registros viejos: fotos, cuentas, banners y pedidos', () => {
        expect(toEntry(log('UPDATE_PRODUCT_PHOTO', { product: 'Local', product_id: 'p1', before: 'https://a/1.webp', after: 'https://a/2.webp', placement: {} }))).toMatchObject({
            title: 'Foto cambiada', subject: 'Local', image: 'https://a/2.webp', photos: { before: 'https://a/1.webp' }, link: { label: 'Abrir producto' }, changes: [],
        });
        expect(toEntry(log('UPDATE_BANK_ACCOUNT', { Banco: 'Banco A', Titular: 'Uno → Dos' }))).toMatchObject({
            subject: 'Banco A', changes: [{ label: 'Titular', before: 'Uno', after: 'Dos' }],
        });
        expect(toEntry(log('UPDATE_SPECIAL_BANNER', { Banner: 'Portada' })).subject).toBe('Portada');
        expect(toEntry(log('RECEIVE_SHIRTS', { items: [{ id: 'x', received: 1 }], completed_orders: [] })).subject).toBe('En 1 renglón de pedido');
        expect(toEntry(log('UPDATE_PRODUCT', { changes: [{ label: 'Precio', before: 'L 1', after: 'L 2' }] })).title).toBe('Precio cambiado');
        expect(toEntry(log('ALGO_NUEVO', null))).toMatchObject({ title: 'algo nuevo', subject: '' });
    });

    it('junta lo repetido por día de Honduras, pero lo borrado siempre se ve', () => {
        const photo = (time: string) => log('UPDATE_PRODUCT_PHOTO', { product: 'Local' }, time);
        const days = groupActivity([
            photo('2026-03-11T04:00:00Z'), photo('2026-03-11T03:00:00Z'), photo('2026-03-11T02:00:00Z'),
            log('DELETE_DISCOUNT', { subject: 'A' }), log('DELETE_DISCOUNT', { subject: 'B' }), log('DELETE_DISCOUNT', { subject: 'C' }),
            photo('2026-03-10T05:00:00Z'),
        ].map(toEntry));
        expect(days.map(({ day, groups }) => [day, groups.map((group) => group.entries.length)])).toEqual([['2026-03-10', [3, 1, 1, 1]], ['2026-03-09', [1]]]);
        expect(groupTitle(days[0].groups[0])).toBe('3 fotos cambiadas');
        expect(groupTimes(days[0].groups[0])).toMatch(/^Entre 8:00.* y 10:00/);
        expect(days[0].groups[1].entries[0].danger).toBe(true);
    });

    it('nombra los días', () => {
        expect(dayLabel('2026-03-10', '2026-03-10', '2026-03-09')).toBe('Hoy');
        expect(dayLabel('2026-03-09', '2026-03-10', '2026-03-09')).toBe('Ayer');
        expect(dayLabel('2026-03-02', '2026-03-10', '2026-03-09')).toMatch(/^Lunes/);
    });
});

describe('qué cambió en un producto', () => {
    const product = (price: number, extra: object = {}, variants: object[] = []) =>
        toSnapshot({
            name: 'Local', active: true, featured: false, image_url: 'https://a/1.webp', description: '', teams: { name: 'Equipo' }, brands: null, leagues: null, categories: null,
            product_variants: [
                { id: 'v1', version: 'Fan', price, active: true, original_price: 0, active_original_price: false, product_variant_costs: { cost: 600 }, variant_sizes: [{ active: true, sizes: { label: 'S' } }, { active: false, sizes: { label: 'M' } }] },
                ...variants,
            ],
            ...extra,
        });

    it('dice precio, costo, tallas y versiones con el antes y el después', () => {
        expect(productChanges(product(899), product(899))).toEqual([]);
        expect(productChanges(product(899), product(1145.5))).toEqual([{ label: 'Precio', before: 'L 899', after: 'L 1,145.50' }]);
        const player = { id: 'v2', version: 'Player', price: 1200, active: true, variant_sizes: [] };
        expect(productChanges(product(899), product(950, { active: false }, [player]))).toEqual([
            { label: 'Precio (Aficionado)', before: 'L 899', after: 'L 950' },
            { label: 'Versión Jugador', before: 'nada', after: 'L 1,200' },
            { label: 'Visible en la tienda', before: 'sí', after: 'no' },
        ]);
        expect(product(899).versions[0].fields).toMatchObject({ Tallas: 'S', Costo: 'L 600' });
    });
});
