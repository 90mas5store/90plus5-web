import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ShareMorphButton from '@/components/ui/ShareMorphButton';
import { SHARE_COPY } from '@/lib/config/share';
import { buildEmailShareUrl, buildMatchShareData, buildWhatsAppShareUrl } from '@/lib/share';

const payload = { title: 'Barcelona – Local', message: 'Mirá esta *camisa*', url: 'https://tienda.test/producto/x?t=M' };

describe('ShareMorphButton', () => {
    const onShare = vi.fn();
    const writeText = vi.fn();

    beforeEach(() => {
        onShare.mockReset();
        writeText.mockReset().mockResolvedValue(undefined);
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    });

    afterEach(() => vi.restoreAllMocks());

    const openMenu = () => {
        render(
            <div>
                <p>afuera</p>
                <input aria-label="otro campo" />
                <ShareMorphButton getShareData={() => payload} onShare={onShare} />
            </div>
        );
        const trigger = screen.getByRole('button', { name: SHARE_COPY.trigger });
        fireEvent.click(trigger);
        return trigger;
    };

    it('abre el menú, enfoca la primera opción y no cuenta un compartido al abrir', () => {
        const trigger = openMenu();
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('menuitem', { name: SHARE_COPY.copyLink })).toHaveFocus();
        expect(onShare).not.toHaveBeenCalled();
    });

    it('Esc cierra solo el menú, sin llegar al modal, y devuelve el foco', () => {
        const modalEsc = vi.fn();
        window.addEventListener('keydown', modalEsc);
        const trigger = openMenu();
        fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(trigger).toHaveFocus();
        expect(modalEsc).not.toHaveBeenCalled();

        fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
        expect(modalEsc).toHaveBeenCalledTimes(1);
        window.removeEventListener('keydown', modalEsc);
    });

    it('tocar afuera cierra y devuelve el foco', async () => {
        const trigger = openMenu();
        fireEvent.pointerUp(screen.getByText('afuera'));
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        await waitFor(() => expect(trigger).toHaveFocus());
    });

    it('con mouse el foco vuelve sin contorno; con teclado el contorno se ve', async () => {
        const trigger = openMenu();
        const root = trigger.parentElement!.parentElement!;
        expect(root.className).not.toContain('outline-none');
        fireEvent.keyDown(document.activeElement!, { key: 'Escape' });

        fireEvent.click(trigger, { detail: 1 });
        fireEvent.pointerUp(screen.getByText('afuera'));
        await waitFor(() => expect(trigger).toHaveFocus());
        expect(root.className).toContain('outline-none');

        fireEvent.keyUp(trigger, { key: 'Tab' });
        expect(root.className).not.toContain('outline-none');
    });

    it('tocar otro control cierra sin robarle el foco', async () => {
        const trigger = openMenu();
        const field = screen.getByLabelText('otro campo');
        field.focus();
        fireEvent.pointerUp(field);
        await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(field).toHaveFocus();
    });

    it('copiar cuenta un solo compartido, copia el link y lo confirma en el botón', async () => {
        const trigger = openMenu();
        fireEvent.click(screen.getByRole('menuitem', { name: SHARE_COPY.copyLink }));
        expect(await screen.findByText(SHARE_COPY.copied)).toBeInTheDocument();
        expect(writeText).toHaveBeenCalledWith(payload.url);
        expect(onShare).toHaveBeenCalledTimes(1);
        expect(onShare).toHaveBeenCalledWith('copy');
        expect(trigger).toHaveFocus();
    });

    it('las flechas recorren las opciones', () => {
        openMenu();
        fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
        expect(screen.getByRole('menuitem', { name: SHARE_COPY.whatsapp })).toHaveFocus();
        fireEvent.keyDown(document.activeElement!, { key: 'End' });
        expect(screen.getByRole('menuitem', { name: SHARE_COPY.email })).toHaveFocus();
        fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
        expect(screen.getByRole('menuitem', { name: SHARE_COPY.copyLink })).toHaveFocus();
    });
});

describe('enlaces de compartir', () => {
    it('WhatsApp se abre sin número para elegir contacto', () => {
        const url = new URL(buildWhatsAppShareUrl(payload));
        expect(url.pathname).toBe('/send');
        expect(url.searchParams.has('phone')).toBe(false);
        expect(url.searchParams.get('text')).toBe(`${payload.message}\n${payload.url}`);
    });

    it('el email no lleva las negritas de WhatsApp', () => {
        const url = new URL(buildEmailShareUrl(payload));
        expect(url.searchParams.get('subject')).toBe(payload.title);
        expect(url.searchParams.get('body')).toContain('Mirá esta camisa');
    });

    it('el partido comparte marcador y enlace al catálogo', () => {
        const data = buildMatchShareData({
            origin: 'https://tienda.test',
            homeName: 'Real España',
            awayName: 'Olimpia',
            homeScore: 2,
            awayScore: 1,
            status: 'Finalizado',
        });
        expect(data.message).toContain('*Real España 2 - 1 Olimpia* (Finalizado)');
        expect(data.url).toBe('https://tienda.test/catalogo?match=Real%20Espa%C3%B1a');
    });
});
