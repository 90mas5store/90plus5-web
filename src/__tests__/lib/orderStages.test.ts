import { describe, expect, it } from 'vitest';
import {
    ALL_ORDER_STATUSES, getStatusLabel, ORDER_STAGES, resolveStatusFilter, stageHref, withLegacyStatuses,
} from '@/lib/config/orderStatus';
import { parseOperacionesTab } from '@/components/admin/operaciones/types';

describe('etapas de pedidos', () => {
    it('cada estado de la base de datos cae en una sola etapa', () => {
        const covered = ORDER_STAGES.flatMap((s) => withLegacyStatuses(s.statuses));
        expect([...covered].sort()).toEqual([...ALL_ORDER_STATUSES].sort());
    });

    it('todo estado tiene un nombre para mostrar', () => {
        for (const status of ALL_ORDER_STATUSES) expect(getStatusLabel(status)).not.toBe(status);
    });

    it('filtra por etapa, incluyendo los que están en proveedor', () => {
        expect(resolveStatusFilter('camino')).toEqual(expect.arrayContaining(['processing', 'in_transit', 'shipped_to_hn', 'in_customs']));
        expect(stageHref('camino')).toBe('/admin/orders?status=camino');
    });

    it('los enlaces guardados con un estado suelto siguen sirviendo', () => {
        expect(resolveStatusFilter('deposit_paid')).toEqual(['deposit_paid', 'payment_verified']);
        expect(resolveStatusFilter('cancelled')).toEqual(['Cancelled', 'cancelled']);
        expect(parseOperacionesTab('fabrica')).toBe('camisas');
    });

    it('sin filtro o con uno inventado no filtra', () => {
        expect(resolveStatusFilter('')).toBeNull();
        expect(resolveStatusFilter('toString')).toBeNull();
        expect(parseOperacionesTab('otra')).toBe('orders');
    });
});
