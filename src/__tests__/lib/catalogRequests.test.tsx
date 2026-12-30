import { act, renderHook, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useCatalogProducts } from '@/hooks/useCatalogProducts';
import { DEFAULT_FILTERS } from '@/lib/catalog/filters';
import type { Product } from '@/lib/types';
import type { ToastHook } from '@/types/checkout';

const pending = vi.hoisted(() => new Map<string, (ids: string[]) => void>());
vi.mock('@/lib/api', () => ({
    getCatalogPaginated: ({ color }: { color: string }) =>
        new Promise((resolve) => {
            pending.set(color, (ids) => resolve({ data: ids.map((id) => ({ id })), count: ids.length }));
        }),
}));

const toast = { error: vi.fn() } as unknown as ToastHook;
const base = {
    initialProducts: [{ id: 'inicial' } as Product],
    initialTotal: 1,
    queryParam: null,
    selectedCategoryObj: null,
    selectedLeagueObj: null,
    equipoSeleccionado: null,
    marcaSeleccionada: null,
    config: null,
    categoriaParam: null,
    ligaParam: null,
    toast,
};
const withColor = (color: string) => ({ ...base, catalogFilters: { ...DEFAULT_FILTERS, color } });

it('una respuesta lenta no pisa a la del último filtro elegido', async () => {
    const { result, rerender } = renderHook((props) => useCatalogProducts(props), {
        initialProps: { ...base, catalogFilters: DEFAULT_FILTERS },
    });
    const ids = () => result.current.productos.map((p) => p.id);

    rerender(withColor('rojo'));
    await waitFor(() => expect(pending.has('rojo')).toBe(true));
    rerender(withColor('azul'));
    await waitFor(() => expect(pending.has('azul')).toBe(true));

    await act(async () => pending.get('rojo')!(['roja']));
    expect(ids()).toEqual(['inicial']);
    expect(result.current.loading).toBe(true);

    await act(async () => pending.get('azul')!(['azul-1', 'azul-2']));
    expect(ids()).toEqual(['azul-1', 'azul-2']);
    expect(result.current.loading).toBe(false);
});
