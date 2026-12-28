import { afterEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ProductTextsTab from '@/components/admin/catalogo/ProductTextsTab';
import { INITIAL_PRODUCT_DETAILS } from '@/lib/config/productDetails';

afterEach(() => vi.unstubAllGlobals());

const row = (id: string, name: string, description = '') => ({
    id, slug: id, name, description, color: '', season: null, image: null, owner: 'Club', isShoe: false,
});

it('guarda solo los productos cambiados y conserva los que fallaron', async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) =>
        Response.json(
            init
                ? { saved: ['p1'] }
                : { details: INITIAL_PRODUCT_DETAILS, products: [row('p1', '1ra Equipación'), row('p2', 'Gorra'), row('p3', 'Polo')] }
        )
    );
    vi.stubGlobal('fetch', fetchMock);
    render(<ProductTextsTab />);

    fireEvent.click(await screen.findByRole('button', { name: 'Usar «Local»' }));
    fireEvent.change(screen.getByLabelText('Descripción de Club 1ra Equipación'), { target: { value: 'Rayas finas.' } });
    fireEvent.change(screen.getByLabelText('Descripción de Club Gorra'), { target: { value: 'Gorra oficial.' } });
    fireEvent.change(screen.getByLabelText('Color de Club 1ra Equipación'), { target: { value: 'Negro' } });
    expect(screen.getByText(/Revisá «oficial»/)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Guardar 2' })[0]);

    await waitFor(() => expect(screen.getAllByRole('button', { name: 'Guardar 1' })).toHaveLength(2));
    expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body)).products).toEqual([
        { id: 'p1', name: 'Local', description: 'Rayas finas.', color: 'Negro' },
        { id: 'p2', name: 'Gorra', description: 'Gorra oficial.', color: '' },
    ]);
    expect(screen.queryByLabelText('Descripción de Club Local')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Descripción de Club Gorra')).toHaveValue('Gorra oficial.');
});
