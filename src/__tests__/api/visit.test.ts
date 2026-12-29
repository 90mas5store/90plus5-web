import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { rpc, checkRateLimit } = vi.hoisted(() => ({ rpc: vi.fn(), checkRateLimit: vi.fn() }));
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({ rpc }) }));
vi.mock('@/lib/rateLimit', () => ({ checkRateLimit, getClientIp: () => '10.0.0.1' }));

import { POST } from '@/app/api/analytics/visit/route';

const visit = (body: unknown, headers: Record<string, string> = {}) =>
    POST(new NextRequest('https://tienda.test/api/analytics/visit', { method: 'POST', body: JSON.stringify(body), headers }));
const FROM_INSTAGRAM = { referrer: 'https://l.instagram.com', utmSource: null };

beforeEach(() => {
    vi.clearAllMocks();
    rpc.mockResolvedValue({ error: null });
    checkRateLimit.mockResolvedValue({ allowed: true });
});

describe('POST /api/analytics/visit', () => {
    it('suma una visita guardando solo el día y el canal', async () => {
        expect((await visit(FROM_INSTAGRAM)).status).toBe(200);
        expect(rpc).toHaveBeenCalledExactlyOnceWith('count_visit', {
            p_day: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
            p_source: 'Instagram',
        });
    });

    it('no cuenta bots, centros de datos ni aparatos del equipo', async () => {
        await visit(FROM_INSTAGRAM, { 'user-agent': 'Googlebot/2.1' });
        await visit(FROM_INSTAGRAM, { 'x-vercel-ip-country': 'US', 'x-vercel-ip-city': 'Ashburn' });
        await visit(FROM_INSTAGRAM, { cookie: '90plus5_ignore_analytics=true' });
        expect(rpc).not.toHaveBeenCalled();
    });

    it('rechaza datos inválidos y demasiados intentos', async () => {
        expect((await visit({ referrer: 5 })).status).toBe(400);
        checkRateLimit.mockResolvedValue({ allowed: false });
        expect((await visit(FROM_INSTAGRAM)).status).toBe(429);
        expect(rpc).not.toHaveBeenCalled();
    });

    it('avisa si la base no pudo sumar', async () => {
        rpc.mockResolvedValue({ error: { message: 'sin tabla' } });
        expect((await visit(FROM_INSTAGRAM)).status).toBe(500);
    });
});
