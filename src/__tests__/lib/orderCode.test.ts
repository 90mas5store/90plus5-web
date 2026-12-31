import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { parseOrderCode } from '@/lib/orders/orderCode';

const createAdminClient = vi.hoisted(() => vi.fn());
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient }));
vi.mock('@/components/pagar/OrderPaymentCenter', () => ({ default: () => null }));

import PagarPedidoPage from '@/app/pagar/[orderId]/page';

const UUID = 'a1b2c3d4-0000-4000-8000-000000000000';

describe('parseOrderCode', () => {
    it('acepta el UUID completo y el código de 8 caracteres', () => {
        expect(parseOrderCode(UUID.toUpperCase())).toEqual({ kind: 'uuid', id: UUID });
        expect(parseOrderCode(' #A1B2C3D4 ')).toEqual({
            kind: 'short',
            minId: 'a1b2c3d4-0000-0000-0000-000000000000',
            maxId: 'a1b2c3d4-ffff-ffff-ffff-ffffffffffff',
        });
    });

    it.each(['', 'a1b2', 'a1b2c3d', 'a1b2c3d4e', 'a1b2-c3d', 'zzzzzzzz'])('rechaza "%s"', (code) => {
        expect(parseOrderCode(code)).toBeNull();
    });
});

describe('/pagar/[orderId]', () => {
    it.each(['a1b2', 'a1b2c3d'])('no consulta pedidos con el código parcial "%s"', async (orderId) => {
        const html = renderToStaticMarkup(await PagarPedidoPage({ params: Promise.resolve({ orderId }) }));
        expect(html).toContain('Enlace de pedido inválido');
        expect(createAdminClient).not.toHaveBeenCalled();
    });
});
