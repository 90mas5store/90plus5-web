import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';

const { makeUniformPhoto, uploadToStorage } = vi.hoisted(() => ({ makeUniformPhoto: vi.fn(), uploadToStorage: vi.fn() }));
vi.mock('@/lib/image/uniformPhoto', () => ({ makeUniformPhoto, compressPhoto: vi.fn() }));
vi.mock('@/lib/images/uploadToStorage', () => ({ uploadToStorage }));
vi.mock('@/lib/supabase/client', () => ({ createClient: () => ({}) }));
vi.mock('@/components/admin/image-editor/ImageTouchUpModal', () => ({ default: () => null }));

import ProductPhotosTab from '@/components/admin/catalogo/photos/ProductPhotosTab';
import { NotPlainError } from '@/lib/image/removeBackground';

const row = (id: string, name: string) => ({ id, name, owner: 'Club', image: `/${id}.webp`, previous: null });
const fetchMock = vi.fn(async (_url: string, init?: RequestInit) =>
    Response.json(init ? { image: '/p1.webp' } : { products: [row('p1', 'Local'), row('p2', 'Visita'), row('p3', 'Gorra'), row('p4', 'Polo')] })
);

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    URL.createObjectURL = vi.fn(() => 'blob:nueva');
    URL.revokeObjectURL = vi.fn();
    uploadToStorage.mockResolvedValue('/p1-nueva.webp');
    makeUniformPhoto.mockImplementation(async (url: string) => {
        if (url === '/p3.webp') throw new NotPlainError('El fondo no es liso');
        if (url === '/p4.webp') return null;
        return { blob: new Blob(['x'], { type: 'image/webp' }), originalPlacement: { x: 0, y: 0, width: 1, height: 1 } };
    });
});
afterEach(() => vi.unstubAllGlobals());

const writes = () => fetchMock.mock.calls.filter(([, init]) => init);

it('prepara todas sin tocar la tienda y solo cambia la aprobada, que se puede deshacer', async () => {
    render(<ProductPhotosTab />);
    fireEvent.click(await screen.findByRole('button', { name: 'Preparar 4 fotos' }));

    await screen.findByRole('button', { name: 'Por aprobar · 2' });
    await screen.findByRole('button', { name: 'A mano · 1' });
    await screen.findByRole('button', { name: 'Listas · 1' });
    expect(uploadToStorage).not.toHaveBeenCalled();
    expect(writes()).toHaveLength(0);

    fireEvent.click(within(screen.getByRole('listitem', { name: 'Club Local' })).getByRole('button', { name: 'Aprobar' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Listas · 2' }));
    expect(writes()).toHaveLength(1);
    expect(JSON.parse(String(writes()[0][1]?.body))).toEqual({ id: 'p1', current: '/p1.webp', next: '/p1-nueva.webp', placement: { x: 0, y: 0, width: 1, height: 1 } });

    fireEvent.click(screen.getByRole('button', { name: 'Volver a la anterior' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Listas · 1' })).toBeInTheDocument());
    expect(JSON.parse(String(writes()[1][1]?.body))).toEqual({ id: 'p1', current: '/p1-nueva.webp' });
});
