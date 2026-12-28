import { describe, expect, it } from 'vitest';
import { buildOrderStages, CUSTOMER_ORDER_STATUS } from '@/lib/orders/customerStatus';

const stagesFor = (status: string, history: { status_id: string; date: string }[] = []) =>
    buildOrderStages(CUSTOMER_ORDER_STATUS[status].progress, history);
const current = (status: string) => stagesFor(status).find((stage) => stage.state === 'current')?.name;

describe('buildOrderStages', () => {
    it('ubica el pedido en su etapa', () => {
        expect(current('pending_payment_50')).toBe('Pedido recibido');
        expect(current('shipped_to_hn')).toBe('En camino a Honduras');
        // Falta el saldo, pero la camisa sigue en el país
        expect(current('pending_second_payment')).toBe('En Honduras');
        expect(current('paid_full')).toBe('Va hacia vos');
    });

    it('da por listas todas las etapas cuando se entregó', () => {
        expect(stagesFor('completed').every((stage) => stage.state === 'done')).toBe(true);
    });

    it('pone fecha solo a lo que pasó, sin inventar las etapas saltadas', () => {
        const stages = stagesFor('shipped_to_hn', [
            { status_id: 'pending_payment_50', date: '2026-03-01' },
            { status_id: 'deposit_paid', date: '2026-03-02' },
            { status_id: 'shipped_to_hn', date: '2026-03-10' },
        ]);
        expect(stages.map((stage) => stage.date)).toEqual(['2026-03-01', '2026-03-02', null, '2026-03-10', null, null, null]);
    });
});
