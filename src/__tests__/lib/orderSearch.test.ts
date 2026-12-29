import { describe, expect, it } from 'vitest';
import { buildOrderSearchFilter } from '@/lib/orders/orderSearch';

const UUID = 'a1b2c3d4-1111-4111-8111-111111111111';

describe('buildOrderSearchFilter', () => {
    it('nunca usa ilike sobre el id, que es uuid', () => {
        for (const term of ['carlos', 'a1b2c3d4', UUID, '9988']) {
            expect(buildOrderSearchFilter(term)).not.toContain('id.ilike');
        }
    });

    it('encuentra un pedido por su código corto, con o sin #', () => {
        for (const term of ['A1B2C3D4', '#a1b2c3d4']) {
            expect(buildOrderSearchFilter(term)).toContain(
                'and(id.gte.a1b2c3d4-0000-0000-0000-000000000000,id.lte.a1b2c3d4-ffff-ffff-ffff-ffffffffffff)'
            );
        }
        expect(buildOrderSearchFilter(UUID)).toContain(`id.eq.${UUID}`);
    });

    it('busca correos con puntos', () => {
        expect(buildOrderSearchFilter('ana.lopez@mail.com')).toContain('customer_email.ilike.%ana_lopez@mail_com%');
    });

    it('no deja inyectar otros filtros', () => {
        expect(buildOrderSearchFilter('x%,status.eq.completed')?.split(',')).toHaveLength(3);
        expect(buildOrderSearchFilter('),(')).toBeNull();
        expect(buildOrderSearchFilter('   ')).toBeNull();
    });
});
