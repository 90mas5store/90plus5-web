import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

const shirt = { name: 'Local', gender: 'man', color_name: 'Blanco', teams: { name: 'Equipo X' }, brands: null };
const rows = [
    { ...shirt, slug: 'local-nueva', season: '2030/31' },
    { ...shirt, slug: 'local-vieja', season: '2029/30' },
    { ...shirt, slug: 'local-mujer', season: '2029/30', gender: 'woman' },
];
vi.mock('@/lib/supabase/client', () => {
    const query = { select: () => query, eq: () => query, is: () => query, not: () => query, order: () => Promise.resolve({ data: rows, error: null }) };
    return { createClient: () => ({ from: () => query }) };
});

import ShareLinkSheet from '@/components/admin/share/ShareLinkSheet';
import { productTarget } from '@/lib/admin/shareTarget';
import { SITE_URL } from '@/lib/config/site';

const writeText = vi.fn(() => Promise.resolve());
const copy = (label: string) => act(async () => void fireEvent.click(screen.getByRole('button', { name: `Copiar enlace para ${label}` })));

beforeEach(() => {
    writeText.mockClear();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
});

it('copia la página principal con la marca de cada red', async () => {
    render(<ShareLinkSheet onClose={() => {}} />);
    await screen.findByText('Página principal');
    await copy('Instagram');
    expect(writeText).toHaveBeenLastCalledWith(`${SITE_URL}/?utm_source=instagram`);
    await copy('WhatsApp');
    expect(writeText).toHaveBeenLastCalledWith(`${SITE_URL}/?utm_source=whatsapp`);
});

it('distingue camisas con el mismo nombre por temporada y para quién son', async () => {
    render(<ShareLinkSheet onClose={() => {}} />);
    fireEvent.click(await screen.findByText('Página principal'));
    const options = screen.getAllByRole('button', { name: /Equipo X · Local/ }).map(({ textContent }) => textContent);
    expect(options).toEqual(['Equipo X · Local2030/31 · Hombre · Blanco', 'Equipo X · Local2029/30 · Hombre · Blanco', 'Equipo X · Local2029/30 · Mujer · Blanco']);
    fireEvent.click(screen.getByRole('button', { name: /2029\/30 · Hombre/ }));
    // Ya elegida, sigue diciendo cuál es
    expect(screen.getByText('2029/30 · Hombre · Blanco')).toBeInTheDocument();
    await copy('TikTok');
    expect(writeText).toHaveBeenLastCalledWith(`${SITE_URL}/producto/local-vieja?utm_source=tiktok`);
});

it('desde una camisa no pregunta qué compartir', async () => {
    render(<ShareLinkSheet product={productTarget({ name: 'Local', slug: 'local-vieja', owner: 'Equipo X', season: '2029/30', gender: 'man' })} onClose={() => {}} />);
    expect(screen.queryByText('Qué compartís')).toBeNull();
    expect(screen.getByText('2029/30 · Hombre')).toBeInTheDocument();
    await copy('Facebook');
    expect(writeText).toHaveBeenLastCalledWith(`${SITE_URL}/producto/local-vieja?utm_source=facebook`);
});
