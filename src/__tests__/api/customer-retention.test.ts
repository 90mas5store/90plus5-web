// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const sendStoreEmail = vi.fn();
const hasOrders = vi.fn();
const getAvailableAlerts = vi.fn();
const upsert = vi.fn();
const removeCart = vi.fn();
const restoreCartItems = vi.fn();

vi.mock('@/lib/communications/sendStoreEmail', () => ({ sendStoreEmail: (...args: unknown[]) => sendStoreEmail(...args) }));
vi.mock('@/lib/orders/customerOrders', () => ({ hasOrders: (email: string) => hasOrders(email) }));
vi.mock('@/lib/customerAlertsSettings', () => ({ getAvailableAlerts: () => getAvailableAlerts(), requireCustomerAlerts: vi.fn() }));
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({ from: () => ({ upsert, delete: () => ({ eq: removeCart }) }) }) }));
vi.mock('@/lib/catalog/catalogEntities', () => ({
    getCatalogEntity: async (_: string, slug: string) => (slug === 'olimpia' ? { slug: 'olimpia', name: 'CD Olimpia' } : null),
}));
vi.mock('@/lib/cart/savedCart', async (original) => ({ ...(await original<object>()), restoreCartItems: () => restoreCartItems() }));
vi.mock('next/headers', () => ({ cookies: () => ({ get: () => undefined }) }));

import { POST as access } from '@/app/api/orders/access/route';
import { GET as enter } from '@/app/mis-pedidos/entrar/route';
import { POST as subscribe } from '@/app/api/alerts/subscribe/route';
import { POST as confirm } from '@/app/api/alerts/confirm/route';
import { POST as saveCart, PUT as openCart } from '@/app/api/cart/saved/route';
import { POST as emailCart } from '@/app/api/cart/email/route';
import { GET as cron } from '@/app/api/cron/customer-alerts/route';
import { openToken } from '@/lib/security/sealedToken';

let ip = 0;
const post = (body: unknown) =>
    new Request('http://localhost/api', { method: 'POST', headers: { 'x-forwarded-for': `10.0.0.${++ip}` }, body: JSON.stringify(body) });
const tokenIn = (call = 0) => new URL(sendStoreEmail.mock.calls[call][0].ctaUrl).searchParams.get('t');

beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('CUSTOMER_LINK_SECRET', 'clave');
    vi.stubEnv('UPSTASH_REDIS_REST_URL', '');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    getAvailableAlerts.mockResolvedValue({ cart: true, closing: true, team: true });
    sendStoreEmail.mockResolvedValue(undefined);
    upsert.mockResolvedValue({ error: null });
});

describe('Mis pedidos', () => {
    it('responde igual haya o no pedidos, y solo escribe a quien compró', async () => {
        hasOrders.mockImplementation(async (email: string) => email === 'ana@example.com');
        const [yes, no] = await Promise.all([access(post({ email: 'Ana@Example.com' })), access(post({ email: 'otra@example.com' }))]);
        expect([yes.status, await yes.text()]).toEqual([no.status, await no.text()]);
        expect(sendStoreEmail).toHaveBeenCalledTimes(1);
        expect(sendStoreEmail.mock.calls[0][0].to).toBe('ana@example.com');
        expect(sendStoreEmail.mock.calls[0][0].ctaUrl).not.toContain('ana');
    });

    it('una falla del correo tampoco se nota desde afuera', async () => {
        hasOrders.mockResolvedValue(true);
        sendStoreEmail.mockRejectedValue(new Error('caído'));
        expect((await access(post({ email: 'falla@example.com' }))).status).toBe(200);
    });

    it('cambia el enlace por una cookie cerrada y limpia la dirección', async () => {
        hasOrders.mockResolvedValue(true);
        await access(post({ email: 'cookie@example.com' }));
        const response = await enter(new NextRequest(`http://localhost/mis-pedidos/entrar?t=${tokenIn()}`));
        expect(new URL(response.headers.get('location')!).search).toBe('');
        const cookie = response.cookies.get('mis_pedidos')!;
        expect(cookie).toMatchObject({ httpOnly: true, sameSite: 'lax', path: '/mis-pedidos' });
        expect(openToken('orders-session', cookie.value)?.email).toBe('cookie@example.com');
        // El enlace del correo no sirve como sesión
        expect(openToken('orders-session', tokenIn())).toBeNull();
    });

    it('un enlace inválido no abre nada', async () => {
        const response = await enter(new NextRequest('http://localhost/mis-pedidos/entrar?t=inventado'));
        expect(response.headers.get('location')).toContain('vencido=1');
        expect(response.cookies.get('mis_pedidos')).toBeUndefined();
    });

    it('frena los intentos repetidos sobre un mismo correo', async () => {
        hasOrders.mockResolvedValue(false);
        const statuses = (await Promise.all(Array.from({ length: 4 }, () => access(post({ email: 'repetido@example.com' }))))).map(({ status }) => status);
        expect(statuses).toEqual([200, 200, 200, 429]);
    });
});

describe('pedir un aviso', () => {
    it('no guarda nada hasta que se confirma desde el correo', async () => {
        const response = await subscribe(post({ email: 'eva@example.com', topic: 'team', teamSlug: 'olimpia' }));
        expect(response.status).toBe(200);
        expect(upsert).not.toHaveBeenCalled();

        const confirmed = await confirm(post({ token: tokenIn() }));
        expect(await confirmed.json()).toMatchObject({ label: 'modelos nuevos de CD Olimpia' });
        expect(upsert.mock.calls[0][0]).toMatchObject({ email: 'eva@example.com', topic: 'team', team_slug: 'olimpia' });
    });

    it('rechaza avisos apagados, equipos que no existen y enlaces inventados', async () => {
        expect((await subscribe(post({ email: 'a1@example.com', topic: 'team', teamSlug: 'nadie' }))).status).toBe(404);
        expect((await subscribe(post({ email: 'a2@example.com', topic: 'team' }))).status).toBe(400);
        getAvailableAlerts.mockResolvedValue({ cart: false, closing: false, team: false });
        expect((await subscribe(post({ email: 'a3@example.com', topic: 'closing' }))).status).toBe(409);
        expect((await confirm(post({ token: 'x' }))).status).toBe(400);
        expect(sendStoreEmail).not.toHaveBeenCalled();
    });
});

describe('carrito guardado', () => {
    const item = { product_id: crypto.randomUUID(), variant_id: crypto.randomUUID(), size_id: null, patch_id: null, player_id: null, quantity: 1, number: '10', name: '<b>ANA</b>' };

    it('guarda solo lo elegido y limpia el nombre', async () => {
        expect((await saveCart(post({ email: 'ana@example.com', items: [{ ...item, precio: 1, imagen: 'http://malo' }] }))).status).toBe(200);
        expect(upsert.mock.calls[0][0].items).toEqual([{ ...item, name: 'ANA' }]);
    });

    it('manda el carrito al correo y lo guarda para el recordatorio', async () => {
        restoreCartItems.mockResolvedValue([{ equipo: 'Olimpia', modelo: 'Local', talla: 'M', dorsalNumero: '', dorsalNombre: '', precio: 950, cantidad: 1, imagen: '' }]);
        expect((await emailCart(post({ email: 'Leo@example.com', items: [item] }))).status).toBe(200);
        const [email] = sendStoreEmail.mock.calls[0];
        expect(email).toMatchObject({ to: 'leo@example.com', unsubscribable: true, products: [{ name: 'Olimpia · Local', detail: 'Talla M · L 950' }] });
        expect(openToken('cart-restore', tokenIn())?.id).toBe(upsert.mock.calls[0][0].id);
    });

    it('si el correo no sale, no queda guardado; apagado o agotado, no manda nada', async () => {
        restoreCartItems.mockResolvedValue([{ equipo: 'Olimpia', modelo: 'Local', precio: 950, cantidad: 1 }]);
        sendStoreEmail.mockRejectedValueOnce(new Error('caído'));
        expect((await emailCart(post({ email: 'm1@example.com', items: [item] }))).status).toBe(500);
        expect(removeCart).toHaveBeenCalledWith('id', upsert.mock.calls[0][0].id);

        sendStoreEmail.mockClear();
        restoreCartItems.mockResolvedValue([]);
        expect((await emailCart(post({ email: 'm2@example.com', items: [item] }))).status).toBe(409);
        getAvailableAlerts.mockResolvedValue({ cart: false, closing: true, team: true });
        expect((await emailCart(post({ email: 'm3@example.com', items: [item] }))).status).toBe(409);
        expect(sendStoreEmail).not.toHaveBeenCalled();
    });

    it('no guarda con el aviso apagado ni abre enlaces inventados', async () => {
        getAvailableAlerts.mockResolvedValue({ cart: false, closing: true, team: true });
        expect((await saveCart(post({ email: 'ana@example.com', items: [item] }))).status).toBe(409);
        expect((await openCart(post({ token: 'inventado' }))).status).toBe(400);
        expect(upsert).not.toHaveBeenCalled();
    });
});

describe('tarea diaria', () => {
    it('no corre sin la clave, ni cuando no está configurada', async () => {
        const call = (authorization?: string) => cron(new Request('http://localhost/api/cron/customer-alerts', { headers: authorization ? { authorization } : {} }));
        vi.stubEnv('CRON_SECRET', '');
        expect((await call('Bearer ')).status).toBe(401);
        expect((await call('Bearer undefined')).status).toBe(401);
        vi.stubEnv('CRON_SECRET', 'secreta');
        expect((await call()).status).toBe(401);
        expect((await call('Bearer otra')).status).toBe(401);
    });
});
