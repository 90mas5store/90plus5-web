import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import BannerCopyAssistant from '@/components/admin/special-banners/BannerCopyAssistant';
import SpecialBannerPreview from '@/components/admin/special-banners/SpecialBannerPreview';

afterEach(() => vi.unstubAllGlobals());

const option = { title: 'Noches de Champions', subtitle: 'Las camisas de los que siguen vivos', badge: 'Europa' };

describe('BannerCopyAssistant', () => {
    it('manda el contexto con las camisas y aplica la opción elegida', async () => {
        const fetchMock = vi.fn(async () => Response.json({ options: [option] }));
        vi.stubGlobal('fetch', fetchMock);
        const onApply = vi.fn();
        render(<BannerCopyAssistant title="" shirts={['Inter Milán 1ra Equipación']} onApply={onApply} />);

        fireEvent.change(screen.getByLabelText('¿De qué trata esta colección?'), { target: { value: 'Semana de Champions' } });
        fireEvent.click(screen.getByRole('button', { name: 'Proponer textos con IA' }));
        fireEvent.click(await screen.findByRole('button', { name: 'Usar' }));

        const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
        expect(JSON.parse(String(init.body))).toEqual({ context: 'Semana de Champions', title: '', shirts: ['Inter Milán 1ra Equipación'] });
        expect(onApply).toHaveBeenCalledWith(option);
    });

    it('explica qué falta si no hay clave', async () => {
        vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'Falta la clave' }, { status: 503 })));
        render(<BannerCopyAssistant title="Champions" shirts={[]} onApply={vi.fn()} />);
        fireEvent.click(screen.getByRole('button', { name: 'Proponer textos con IA' }));
        expect((await screen.findByRole('alert')).textContent).toBe('Falta la clave');
    });
});

describe('SpecialBannerPreview', () => {
    it('muestra las camisas elegidas, sin precio', () => {
        const product = { id: 'p1', name: '1ra Equipación', team_name: 'Inter Milán', price: 945, image_url: '/inter.jpg' };
        render(
            <SpecialBannerPreview formData={{ title: 'Champions' }} products={[product as never]} previewOpen onTogglePreview={vi.fn()} previewMode="mobile" onChangePreviewMode={vi.fn()} />
        );
        expect(screen.getByText('Champions')).toBeTruthy();
        expect(screen.getByText('Inter Milán')).toBeTruthy();
        expect(screen.queryByText(/945/)).toBeNull();
    });
});
