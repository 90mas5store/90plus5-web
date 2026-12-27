import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

import SocialLinksTab from '@/components/admin/escaparate/SocialLinksTab';
import SocialBand from '@/components/social/SocialBand';
import { SocialSettingsProvider } from '@/context/SocialSettingsContext';
import { INITIAL_SOCIAL_SETTINGS, socialSettingsSchema } from '@/lib/config/socialLinks';

afterEach(() => vi.unstubAllGlobals());

const withLink = (instagram: string) => socialSettingsSchema.safeParse({ ...INITIAL_SOCIAL_SETTINGS, instagram });

describe('enlaces de redes', () => {
    it('completa https y permite dejar una red vacía', () => {
        expect(socialSettingsSchema.safeParse(INITIAL_SOCIAL_SETTINGS).success).toBe(true);
        expect(withLink(' instagram.com/tienda ').data?.instagram).toBe('https://instagram.com/tienda');
        expect(withLink('').data?.instagram).toBe('');
    });

    it.each(['https://otra.com/x', 'https://instagram.com.otra.com/x', 'http://instagram.com/x', 'javascript:alert(1)', 'https://instagram.com'])(
        'rechaza %s',
        (link) => expect(withLink(link).success).toBe(false)
    );
});

describe('SocialBand', () => {
    it('muestra solo las redes con enlace y se oculta si no hay ninguna', () => {
        const band = (patch: object) => (
            <SocialSettingsProvider settings={{ ...INITIAL_SOCIAL_SETTINGS, ...patch }}><SocialBand /></SocialSettingsProvider>
        );
        const { container, rerender } = render(band({ facebook: '' }));
        expect(screen.getAllByRole('link').map((a) => a.textContent)).toEqual(['Instagram', 'TikTok']);
        rerender(band({ instagram: '', facebook: '', tiktok: '' }));
        expect(container).toBeEmptyDOMElement();
    });
});

describe('SocialLinksTab', () => {
    it('guarda los enlaces y no deja guardar uno inválido', async () => {
        const fetchMock = vi.fn(async (_url: string, init?: RequestInit) =>
            Response.json({ settings: init ? JSON.parse(String(init.body)) : INITIAL_SOCIAL_SETTINGS })
        );
        vi.stubGlobal('fetch', fetchMock);
        render(<SocialLinksTab />);

        const input = await screen.findByLabelText('Instagram');
        const save = screen.getByRole('button', { name: 'Guardar redes' });
        fireEvent.change(input, { target: { value: 'https://otra.com/x' } });
        expect(save).toBeDisabled();
        fireEvent.change(input, { target: { value: 'https://instagram.com/nueva' } });
        fireEvent.click(save);

        await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
        expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body)).instagram).toBe('https://instagram.com/nueva');
    });
});
