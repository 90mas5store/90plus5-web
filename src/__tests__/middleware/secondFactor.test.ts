import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const mockGetUser = vi.fn();
const mockGetSession = vi.fn();
const mockWhitelist = vi.fn();

vi.mock('@/lib/supabase/middleware', () => ({
    createClient: async () => ({
        supabase: { auth: { getUser: mockGetUser, getSession: mockGetSession, signOut: vi.fn() } },
        response: NextResponse.next(),
    }),
}));
vi.mock('@supabase/supabase-js', () => ({
    createClient: () => ({ from: () => ({ select: () => ({ eq: () => ({ single: mockWhitelist }) }) }) }),
}));

import { middleware } from '@/middleware';

const token = (aal: string) => `x.${btoa(JSON.stringify({ aal }))}.x`;
const visit = async (path: string) => {
    const res = await middleware(new NextRequest(`http://localhost:3000${path}`));
    return res.headers.get('location')?.replace('http://localhost:3000', '') ?? 'pasa';
};
const session = (aal: string, status?: string) => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'u1', factors: status ? [{ status }] : undefined } }, error: null });
    mockGetSession.mockResolvedValue({ data: { session: { access_token: token(aal) } } });
};

describe('Ingreso al panel en dos pasos', () => {
    beforeEach(() => {
        vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://localhost');
        vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'prueba');
        mockWhitelist.mockResolvedValue({ data: { id: 'u1' }, error: null });
    });

    it('con la app activada y solo la contraseña, pide el código en cualquier página', async () => {
        session('aal1', 'verified');
        expect(await visit('/admin')).toBe('/admin/verificar');
        expect(await visit('/admin/update-password')).toBe('/admin/verificar');
        expect(await visit('/admin/verificar')).toBe('pasa');
    });

    it('con el código puesto, entra y no vuelve a pedirlo', async () => {
        session('aal2', 'verified');
        expect(await visit('/admin')).toBe('pasa');
        expect(await visit('/admin/verificar')).toBe('/admin');
    });

    it('sin app, o con una a medio configurar, entra como siempre', async () => {
        session('aal1');
        expect(await visit('/admin')).toBe('pasa');
        session('aal1', 'unverified');
        expect(await visit('/admin')).toBe('pasa');
    });

    it('un token ilegible cuenta como primer paso', async () => {
        session('aal1', 'verified');
        mockGetSession.mockResolvedValue({ data: { session: null } });
        expect(await visit('/admin')).toBe('/admin/verificar');
    });

    it('sin sesión se puede abrir la invitación, pero nada más', async () => {
        mockGetUser.mockResolvedValue({ data: { user: null }, error: null });
        expect(await visit('/admin/invitacion')).toBe('pasa');
        expect(await visit('/admin/verificar')).toBe('/admin/login');
        expect(await visit('/admin')).toBe('/admin/login');
    });
});
