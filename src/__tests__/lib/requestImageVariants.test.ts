import { afterEach, describe, expect, it, vi } from 'vitest';
import { requestImageVariants } from '@/lib/images/uploadToStorage';

const ok = { ok: true } as Response;
const mockFetch = (...results: Array<Response | Error>) => {
    const fetchMock = vi.fn();
    results.forEach((result) => (result instanceof Error ? fetchMock.mockRejectedValueOnce(result) : fetchMock.mockResolvedValueOnce(result)));
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
};

describe('requestImageVariants', () => {
    afterEach(() => { vi.unstubAllGlobals(); });

    it('reintenta si se cortó la conexión', async () => {
        const fetchMock = mockFetch(new TypeError('Failed to fetch'), ok);
        await expect(requestImageVariants('https://x/y.png')).resolves.toBeUndefined();
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('si sigue sin conexión, lo dice claro', async () => {
        mockFetch(new TypeError('Failed to fetch'), new TypeError('Failed to fetch'));
        await expect(requestImageVariants('https://x/y.png')).rejects.toThrow('No hay conexión con la tienda');
    });
});
