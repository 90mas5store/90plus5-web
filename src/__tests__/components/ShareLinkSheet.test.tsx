import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

const rows = [{ slug: 'camisa-x', name: 'Camisa X', teams: { name: 'Equipo X' } }];
vi.mock('@/lib/supabase/client', () => {
    const query = { select: () => query, eq: () => query, is: () => query, not: () => query, order: () => Promise.resolve({ data: rows, error: null }) };
    return { createClient: () => ({ from: () => query }) };
});

import ShareLinkSheet from '@/components/admin/share/ShareLinkSheet';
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

it('se puede elegir una camisa', async () => {
    render(<ShareLinkSheet onClose={() => {}} />);
    fireEvent.click(await screen.findByText('Página principal'));
    fireEvent.click(screen.getByRole('button', { name: /Camisa X/ }));
    await copy('TikTok');
    expect(writeText).toHaveBeenLastCalledWith(`${SITE_URL}/producto/camisa-x?utm_source=tiktok`);
});

it('desde una camisa no pregunta qué compartir', async () => {
    render(<ShareLinkSheet product={{ name: 'Camisa X', slug: 'camisa-x' }} onClose={() => {}} />);
    expect(screen.queryByText('Qué compartís')).toBeNull();
    await copy('Facebook');
    expect(writeText).toHaveBeenLastCalledWith(`${SITE_URL}/producto/camisa-x?utm_source=facebook`);
});
