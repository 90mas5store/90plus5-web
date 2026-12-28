import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const EXPENSIVE = id(1);
const CHEAP = id(2);
const HIDDEN = id(3);
const EXPENSIVE_VARIANT = id(11);
const CHEAP_VARIANT = id(12);
const HIDDEN_VARIANT = id(13);
const INACTIVE_VARIANT = id(14);
const ORDER_ID = 'a1b2c3d4-0000-4000-8000-000000000000';

const TABLES: Record<string, Array<Record<string, unknown>>> = {
    products: [
        { id: EXPENSIVE, category_id: 'c', team_id: 't', active: true },
        { id: CHEAP, category_id: 'c', team_id: 't', active: true },
        { id: HIDDEN, category_id: 'c', team_id: 't', active: false },
    ],
    product_variants: [
        { id: EXPENSIVE_VARIANT, product_id: EXPENSIVE, price: 1000, active: true },
        { id: CHEAP_VARIANT, product_id: CHEAP, price: 100, active: true },
        { id: HIDDEN_VARIANT, product_id: HIDDEN, price: 100, active: true },
        { id: INACTIVE_VARIANT, product_id: EXPENSIVE, price: 100, active: false },
    ],
};

const db = vi.hoisted(() => ({
    rpc: vi.fn(),
    registeredPayment: null as null | { amount: number; status: string },
    cardMethod: { id: 'card', code: 'tarjeta', name: 'Tarjeta', type: 'tarjeta', active: true, is_coming_soon: false },
}));

vi.mock('@/lib/supabase/admin', () => ({
    createAdminClient: () => ({
        rpc: db.rpc,
        from: (table: string) => {
            const builder: any = {
                select: () => builder,
                eq: () => builder,
                order: async () => ({ data: table === 'payment_methods' ? [db.cardMethod] : [], error: null }),
                in: async (_col: string, ids: string[]) => ({
                    data: (TABLES[table] ?? []).filter((row) => ids.includes(row.id as string)),
                    error: null,
                }),
                maybeSingle: async () => ({ data: table === 'payments' ? db.registeredPayment : null, error: null }),
            };
            return builder;
        },
    }),
}));
vi.mock('@/lib/rateLimit', () => ({
    checkRateLimit: async () => ({ allowed: true, retryAfterMs: 0 }),
    getClientIp: () => '127.0.0.1',
}));
vi.mock('@/lib/email', () => ({ sendOrderConfirmationEmail: vi.fn(), sendAdminNewOrderEmail: vi.fn() }));

const CHECKOUT_URL = 'https://www.pixelpay.app/tienda/checkout';
const pixelPayFetch = vi.fn();
const sentFields = () => new URLSearchParams(String(pixelPayFetch.mock.calls[0][1].body));

const tokenize = vi.hoisted(() => vi.fn());
vi.mock('@/lib/n1co/client', async (original) => ({
    ...(await original<typeof import('@/lib/n1co/client')>()),
    tokenizeN1coCard: tokenize,
    createN1coCharge: vi.fn().mockResolvedValue({ status: 'FAILED', message: 'rechazado' }),
}));
vi.mock('@/lib/n1co/confirmOrder', () => ({
    confirmN1coOrderPayment: vi.fn(),
    markN1coOrderPaymentFailed: vi.fn(),
}));

import { POST as createOrder } from '@/app/api/orders/create/route';
import { POST as chargeN1co } from '@/app/api/checkout/n1co/charge/route';
import { POST as initiatePixelPay } from '@/app/api/checkout/pixelpay/initiate-session/route';

const line = (overrides: Record<string, unknown> = {}) => ({
    product_id: EXPENSIVE,
    variant_id: EXPENSIVE_VARIANT,
    quantity: 1,
    personalization_type: 'none',
    ...overrides,
});

const order = (items: unknown[] = [line()]) => ({
    customer_name: 'Ana López',
    customer_email: 'ana@example.com',
    customer_phone: '+50499887766',
    shipping_department: 'Cortés',
    shipping_municipality: 'San Pedro Sula',
    shipping_address: 'Barrio El Centro, casa 5',
    payment_method: 'tarjeta',
    items,
    idempotency_key: 'cart-session',
});

const request = (body: unknown) =>
    new NextRequest('http://localhost:3000/api', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
    });

const card = {
    number: '4111111111111111',
    cardHolder: 'Ana Lopez',
    expirationMonth: '12',
    expirationYear: String(new Date().getFullYear() + 2),
    cvv: '123',
};

const routes = [
    ['orders/create', (o: unknown) => createOrder(request(o))],
    ['n1co', (o: unknown) => chargeN1co(request({ orderPayload: o, card }))],
    ['pixelpay', (o: unknown) => initiatePixelPay(request({ orderPayload: o }))],
] as const;

beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_ENABLE_N1CO', 'true');
    vi.stubEnv('NEXT_PUBLIC_ENABLE_PIXELPAY', 'true');
    vi.stubEnv('N1CO_CLIENT_ID', 'test');
    vi.stubEnv('N1CO_CLIENT_SECRET', 'test');
    db.rpc.mockReset().mockResolvedValue({ data: { order_id: ORDER_ID, duplicate: false }, error: null });
    db.registeredPayment = null;
    db.cardMethod.active = true;
    db.cardMethod.is_coming_soon = false;
    pixelPayFetch.mockReset().mockImplementation(async () => Response.json({ success: true, url: CHECKOUT_URL }));
    vi.stubGlobal('fetch', pixelPayFetch);
    tokenize.mockReset().mockResolvedValue({ id: 'card-1' });
});
afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
});

describe.each(routes)('Creación de pedido: %s', (_name, post) => {
    it('cobra el anticipo sobre los productos y deja el envío para el final', async () => {
        await post(order());
        expect(db.rpc.mock.calls[0][1].p_order).toMatchObject({ subtotal: 1000, total_amount: 1140, deposit_amount: 500 });
    });

    it('registra el precio de la base de datos, no el del cliente', async () => {
        await post(order([line({ quantity: 2, unit_price: 1 })]));
        expect(db.rpc).toHaveBeenCalledTimes(1);
        const args = db.rpc.mock.calls[0][1];
        expect(args.p_order.subtotal).toBe(2000);
        expect(args.p_items[0]).toMatchObject({ quantity: 2, unit_price: 1000 });
    });

    it("no crea el pedido si el cupón ya no vale", async () => {
        const res = await post({ ...order(), discount_code: "NOEXISTE" });
        expect(res.status).toBe(400);
        expect((await res.json()).error).toContain("Quitá el cupón");
        expect(db.rpc).not.toHaveBeenCalled();
        expect(tokenize).not.toHaveBeenCalled();
    });

    it.each([-1, 0, 0.5, 1.5, 100, '2'])('rechaza la cantidad %s', async (quantity) => {
        const res = await post(order([line(), line({ quantity })]));
        expect(res.status).toBe(400);
        expect(db.rpc).not.toHaveBeenCalled();
        expect(tokenize).not.toHaveBeenCalled();
    });

    it.each([
        ['variante de otro producto', { variant_id: CHEAP_VARIANT }],
        ['variante inactiva', { variant_id: INACTIVE_VARIANT }],
        ['producto inactivo', { product_id: HIDDEN, variant_id: HIDDEN_VARIANT }],
        ['producto inexistente', { product_id: id(99) }],
        ['variante ausente', { variant_id: null }],
        ['talla inexistente', { size_id: id(98) }],
    ])('rechaza %s', async (_label, overrides) => {
        const res = await post(order([line(overrides)]));
        expect(res.status).toBe(400);
        expect(db.rpc).not.toHaveBeenCalled();
        expect(tokenize).not.toHaveBeenCalled();
    });
});

describe('PixelPay initiate-session', () => {
    it('no expone el nombre del cliente en la URL de retorno', async () => {
        const res = await initiatePixelPay(request({ orderPayload: order() }));
        expect(res.status).toBe(200);
        const returnUrl = new URL(sentFields().get('_complete')!);
        expect(returnUrl.pathname).toBe('/checkout/done');
        expect([...returnUrl.searchParams.keys()]).toEqual(['orderId', 'metodo', 'status']);
        expect(decodeURIComponent(returnUrl.href)).not.toContain('Ana');
    });

    it.each([
        ['la pasarela está deshabilitada', () => vi.stubEnv('NEXT_PUBLIC_ENABLE_PIXELPAY', 'false')],
        ['no hay credenciales en producción', () => vi.stubEnv('NODE_ENV', 'production')],
        ['el admin desactivó la tarjeta', () => { db.cardMethod.active = false; }],
        ['la tarjeta está en "Próximamente"', () => { db.cardMethod.is_coming_soon = true; }],
    ])('responde 503 si %s', async (_label, arrange) => {
        arrange();
        const res = await initiatePixelPay(request({ orderPayload: order() }));
        expect(res.status).toBe(503);
        expect(db.rpc).not.toHaveBeenCalled();
    });

    it('en un pedido repetido cobra el monto ya registrado', async () => {
        db.rpc.mockResolvedValue({ data: { order_id: ORDER_ID, duplicate: true, total: 1500 }, error: null });
        db.registeredPayment = { amount: 750, status: 'pending' };
        await initiatePixelPay(request({ orderPayload: order() }));
        expect(sentFields().get('_amount')).toBe('750.00');
    });

    it('no vuelve a cobrar un pedido repetido ya pagado', async () => {
        db.rpc.mockResolvedValue({ data: { order_id: ORDER_ID, duplicate: true, total: 1500 }, error: null });
        db.registeredPayment = { amount: 750, status: 'verified' };
        const res = await initiatePixelPay(request({ orderPayload: order() }));
        expect(res.status).toBe(409);
        expect(pixelPayFetch).not.toHaveBeenCalled();
    });

    it('no entrega al cliente la firma ni un monto editable', async () => {
        const res = await initiatePixelPay(request({ orderPayload: order() }));
        const text = await res.text();
        expect(JSON.parse(text).redirect_url).toBe(CHECKOUT_URL);
        expect(text).not.toContain('_amount');
        expect(text).not.toContain(sentFields().get('_client_signature')!);
    });

    it('responde 502 sin URL de respaldo si PixelPay no crea el cobro', async () => {
        pixelPayFetch.mockImplementation(async () => new Response('<html></html>', { status: 403 }));
        const res = await initiatePixelPay(request({ orderPayload: order() }));
        expect(res.status).toBe(502);
        expect(await res.json()).not.toHaveProperty('redirect_url');
    });
});
