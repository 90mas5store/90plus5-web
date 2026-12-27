import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock('@/lib/api', () => ({
    getShippingZones: async () => [{ id: 'z1', department: 'Cortés', municipality: 'San Pedro Sula' }],
}));

import OrderPolicyTab from '@/components/admin/bancos/OrderPolicyTab';
import { INITIAL_ORDER_POLICY } from '@/lib/config/orderPolicy';

afterEach(() => vi.unstubAllGlobals());

describe('OrderPolicyTab', () => {
    it('guarda anticipo, cierres y zonas gratis', async () => {
        const fetchMock = vi.fn(async (_url: string, init?: RequestInit) =>
            Response.json({ policy: init ? JSON.parse(String(init.body)) : INITIAL_ORDER_POLICY })
        );
        vi.stubGlobal('fetch', fetchMock);
        render(<OrderPolicyTab />);

        fireEvent.change(await screen.findByLabelText('Anticipo (%)'), { target: { value: '60' } });
        fireEvent.change(screen.getByLabelText('Días de cierre de cada mes'), { target: { value: '20, 10' } });
        await screen.findByText('Cortés');
        fireEvent.change(screen.getByLabelText('Departamento'), { target: { value: 'Cortés' } });
        fireEvent.change(screen.getByLabelText('Municipio que tendrá envío gratis'), { target: { value: 'San Pedro Sula' } });
        fireEvent.click(screen.getByRole('button', { name: 'Guardar reglas' }));

        await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
        const saved = JSON.parse(String(fetchMock.mock.calls[1][1]?.body));
        expect(saved).toMatchObject({ depositPercent: 60, cutoffDays: [10, 20] });
        expect(saved.freeShippingZones).toContainEqual({ department: 'Cortés', municipality: 'San Pedro Sula' });
    });

    it('no deja guardar datos inválidos ni edita si no pudo cargar', async () => {
        vi.stubGlobal('fetch', vi.fn(async () => Response.json({ policy: INITIAL_ORDER_POLICY })));
        const { unmount } = render(<OrderPolicyTab />);
        fireEvent.change(await screen.findByLabelText('Días de cierre de cada mes'), { target: { value: '31' } });
        expect(screen.getByRole('button', { name: 'Guardar reglas' })).toBeDisabled();
        unmount();

        vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 500 })));
        render(<OrderPolicyTab />);
        expect(await screen.findByText(/No se pudieron cargar/)).toBeInTheDocument();
    });
});
