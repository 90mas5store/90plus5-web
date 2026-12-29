import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import BannerPreview from '@/components/admin/special-banners/BannerPreview';

const product = { id: 'p1', name: '1ra Equipación', team_name: 'Inter Milán', price: 945, image_url: '/inter.jpg' };
const other = { id: 'b2', title: 'The Last Dance', active: true };

const page = (title: string) => screen.getByTitle<HTMLIFrameElement>(title).contentDocument!.body;

beforeEach(() =>
    vi.stubGlobal(
        'ResizeObserver',
        class {
            constructor(private notify: () => void) {}
            observe() {
                this.notify();
            }
            disconnect() {}
        }
    )
);

describe('vista previa de una colección', () => {
    it('arma la portada y la página de la colección, con camisas, pestañas y sin precio', async () => {
        render(
            <BannerPreview
                formData={{ id: 'b1', title: 'Champions' }}
                banners={[other as never]}
                products={[product]}
                set={vi.fn()}
            />
        );
        await waitFor(() => expect(page('Portada en Celular').textContent).toContain('Inter Milán'));
        expect(page('Portada en Celular').textContent).toContain('The Last Dance');
        expect(page('Portada en Celular').textContent).not.toContain('945');
        await waitFor(() => expect(page('Página de la colección en Celular').textContent).toContain('1 modelo por encargo'));
    });

    it('"Empezar de nuevo" y el acercamiento cambian solo la pantalla que se mira', () => {
        const set = vi.fn();
        render(
            <BannerPreview
                formData={{ id: 'b1', image_position_desktop: '10% 90%', image_zoom_desktop: 150 }}
                banners={[]}
                products={[]}
                set={set}
            />
        );
        fireEvent.click(screen.getByRole('button', { name: 'PC' }));
        fireEvent.change(screen.getByRole('slider', { name: /Alejar o acercar/ }), { target: { value: '180' } });
        fireEvent.click(screen.getByRole('button', { name: 'Empezar de nuevo' }));
        expect(set.mock.calls).toEqual([[{ image_zoom_desktop: 180 }], [{ image_position_desktop: '50% 50%', image_zoom_desktop: 100 }]]);
    });
});
