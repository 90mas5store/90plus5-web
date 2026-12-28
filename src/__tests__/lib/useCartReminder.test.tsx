import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CartItem } from '@/context/CartContext';
import { useCartReminder } from '@/hooks/useCartReminder';

const item = { id: 'p1', variant_id: 'v1', talla: 'M', equipo: 'Equipo', modelo: 'Modelo', precio: 1, cantidad: 2, imagen: '' } as CartItem;
const calls = () => vi.mocked(fetch).mock.calls.filter(([url]) => url === '/api/cart/saved').map(([, options]) => ({ method: options?.method, body: JSON.parse(String(options?.body)) }));
const wait = () => act(async () => { await vi.advanceTimersByTimeAsync(1500); });

function render(cart = true) {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(JSON.stringify(url === '/api/alerts' ? { cart } : { id: 'x' }))));
    return renderHook(({ email, items }) => useCartReminder(email, items), { initialProps: { email: 'ana@example.com', items: [item] } });
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

describe('recordatorio del carrito', () => {
    it('no guarda nada sin permiso', async () => {
        const { result } = render();
        await wait();
        expect(result.current).toMatchObject({ available: true, accepted: false });
        expect(calls()).toEqual([]);
    });

    it('guarda con permiso, actualiza el mismo carrito y lo borra al desmarcar', async () => {
        const { result, rerender } = render();
        await wait();
        act(() => result.current.change(true));
        await wait();
        rerender({ email: 'ana@example.com', items: [item, { ...item, id: 'p2' }] });
        await wait();
        act(() => result.current.change(false));
        await wait();

        const [first, second, last] = calls();
        expect(first).toMatchObject({ method: 'POST', body: { email: 'ana@example.com', items: [{ product_id: 'p1', quantity: 2 }] } });
        expect(JSON.stringify(first.body)).not.toContain('Modelo');
        expect(second.body.id).toBe(first.body.id);
        expect(second.body.items).toHaveLength(2);
        expect(last).toEqual({ method: 'DELETE', body: { id: first.body.id } });
        expect(calls()).toHaveLength(3);
    });

    it('al comprar (carrito vacío) borra lo guardado', async () => {
        const { result, rerender } = render();
        act(() => result.current.change(true));
        await wait();
        rerender({ email: 'ana@example.com', items: [] });
        await wait();
        expect(calls().map(({ method }) => method)).toEqual(['POST', 'DELETE']);
    });

    it('espera a que el correo esté completo', async () => {
        const { result, rerender } = render();
        rerender({ email: 'ana@', items: [item] });
        act(() => result.current.change(true));
        await wait();
        expect(calls()).toEqual([]);
    });
});
