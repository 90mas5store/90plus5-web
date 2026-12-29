import { render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CONSENT_STORAGE_KEY } from '@/lib/privacy/consent';

vi.mock('@/lib/analytics/exclusion', () => ({ isAnalyticsExcluded: () => false }));

const fetchMock = vi.fn(() => Promise.resolve(new Response()));

/** Cada carga de la página empieza con el módulo limpio, como en el navegador. */
async function load({ referrer = '', type = 'navigate', url = '/' } = {}) {
    vi.resetModules();
    window.history.replaceState(null, '', url);
    vi.spyOn(document, 'referrer', 'get').mockReturnValue(referrer);
    performance.getEntriesByType = vi.fn(() => [{ type, name: new URL(url, window.location.origin).href }]) as unknown as typeof performance.getEntriesByType;
    const { default: VisitCounter } = await import('@/components/analytics/VisitCounter');
    return () => render(<VisitCounter />);
}
const sent = () => JSON.parse((fetchMock.mock.calls as unknown as [string, RequestInit][])[0][1].body as string);

beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    fetchMock.mockClear();
    vi.stubGlobal('fetch', fetchMock);
});
const original = performance.getEntriesByType;
afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    performance.getEntriesByType = original;
});

it('cuenta una sola vez aunque se rechace la medición, sin dejar nada en el aparato', async () => {
    localStorage.setItem(CONSENT_STORAGE_KEY, 'essential');
    const mount = await load({ referrer: 'https://www.google.com/search?q=camisa', url: '/producto/x?utm_source=ig&fbclid=abc' });
    mount();
    mount();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    // Ni la búsqueda, ni la página, ni el identificador del anuncio
    expect(sent()).toEqual({ referrer: 'https://www.google.com', utmSource: 'ig' });
    expect(sessionStorage.length).toBe(0);
    expect(localStorage.length).toBe(1);
});

it('lee el canal del enlace con el que entró, aunque la tienda ya haya limpiado la dirección', async () => {
    const mount = await load({ url: '/catalogo?utm_source=tiktok' });
    window.history.replaceState(null, '', '/catalogo');
    mount();
    expect(sent().utmSource).toBe('tiktok');
});

it.each([
    ['recargar', { type: 'reload' }],
    ['volver atrás', { type: 'back_forward' }],
    ['otra pestaña de la tienda', { referrer: `${window.location.origin}/catalogo` }],
    ['el admin', { url: '/admin/analiticas' }],
])('no cuenta %s', async (_, options) => {
    (await load(options))();
    expect(fetchMock).not.toHaveBeenCalled();
});
