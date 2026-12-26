import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import { createHash } from 'crypto';

// Estado simulado de Supabase
const db = {
    order: null as null | { id: string; order_number: string; status: string },
    payment: null as null | { id: string; amount: number; status: string },
    failUpdate: null as null | 'orders' | 'payments',
    updates: [] as Array<{ table: string; values: Record<string, unknown>; filters: Record<string, unknown> }>,
};

const sendEmail = vi.fn().mockResolvedValue(undefined);
vi.mock('@/lib/email', () => ({ sendOrderStatusUpdateEmail: (...args: unknown[]) => sendEmail(...args) }));

vi.mock('@/lib/supabase/admin', () => ({
    createAdminClient: () => ({
        from: (table: string) => {
            const builder: any = {
                select: () => builder,
                eq: () => builder,
                gte: () => builder,
                lte: () => builder,
                maybeSingle: async () => ({
                    data: table === 'orders' ? db.order : db.payment,
                    error: null,
                }),
                update: (values: Record<string, unknown>) => {
                    const filters: Record<string, unknown> = {};
                    db.updates.push({ table, values, filters });
                    // Simula UPDATE condicional: solo afecta filas que cumplan los filtros
                    const run = async () => {
                        if (db.failUpdate === table) return { data: null, error: { message: 'db down' } };
                        const row = table === 'orders' ? db.order : db.payment;
                        if (!row || (filters.status !== undefined && filters.status !== row.status)) {
                            return { data: [], error: null };
                        }
                        row.status = values.status as string;
                        return {
                            data: [{ id: row.id, customer_name: 'Ana', customer_email: 'ana@example.com' }],
                            error: null,
                        };
                    };
                    const chain: any = {
                        eq: (col: string, val: unknown) => { filters[col] = val; return chain; },
                        select: run,
                    };
                    return chain;
                },
            };
            return builder;
        },
    }),
}));

import { POST } from '@/app/api/checkout/pixelpay/webhook/route';
import { PIXELPAY_SANDBOX_CREDENTIALS } from '@/lib/pixelpay/config';

const hashFor = (orderId: string) =>
    createHash('md5').update([orderId, PIXELPAY_SANDBOX_CREDENTIALS.key, PIXELPAY_SANDBOX_CREDENTIALS.secret].join('|')).digest('hex');

const callback = (body: Record<string, unknown>) =>
    new NextRequest('http://localhost:3000/api/checkout/pixelpay/webhook', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
    });

// Cuerpo con el formato oficial del `_callback` de PixelPay Hosted Payment
const officialBody = (orderId: string, overrides: Record<string, unknown> = {}) => ({
    ref: orderId,
    uuid: 'P-a039903a-449c-4911-bf43-85b776284e97',
    status: 'paid',
    currency: 'HNL',
    amount: 750,
    order: orderId,
    payment_hash: hashFor(orderId),
    ...overrides,
});

describe('PixelPay Webhook (/api/checkout/pixelpay/webhook)', () => {
    beforeEach(() => {
        db.order = { id: 'uuid-1', order_number: 'A1B2C3D4', status: 'pending_payment_50' };
        db.payment = { id: 'pay-1', amount: 750, status: 'pending' };
        db.failUpdate = null;
        db.updates = [];
        sendEmail.mockClear();
    });

    afterEach(() => vi.unstubAllEnvs());

    it('confirma la orden con el payload oficial (campo `order`)', async () => {
        const res = await POST(callback(officialBody('A1B2C3D4')));
        expect(res.status).toBe(200);
        expect(await res.json()).toMatchObject({ success: true, order_id: 'uuid-1' });

        const orderUpdate = db.updates.find(u => u.table === 'orders');
        expect(orderUpdate?.values.status).toBe('deposit_paid');
        // Solo avanza órdenes que siguen en el estado inicial
        expect(orderUpdate?.filters.status).toBe('pending_payment_50');
        expect(db.updates.find(u => u.table === 'payments')?.values.status).toBe('verified');
        expect(sendEmail).toHaveBeenCalledWith(expect.objectContaining({
            customerEmail: 'ana@example.com',
            orderId: 'uuid-1',
            status: 'deposit_paid',
        }));
    });

    it('no modifica órdenes canceladas', async () => {
        db.order!.status = 'cancelled';
        const res = await POST(callback(officialBody('A1B2C3D4')));
        expect(res.status).toBe(200);
        expect(db.updates).toHaveLength(0);
        expect(sendEmail).not.toHaveBeenCalled();
    });

    it('rechaza con 403 si falta el payment_hash', async () => {
        const res = await POST(callback(officialBody('A1B2C3D4', { payment_hash: undefined })));
        expect(res.status).toBe(403);
        expect(db.updates).toHaveLength(0);
    });

    it('rechaza con 403 si el payment_hash es inválido', async () => {
        const res = await POST(callback(officialBody('A1B2C3D4', { payment_hash: hashFor('OTRA-ORDEN') })));
        expect(res.status).toBe(403);
        expect(db.updates).toHaveLength(0);
    });

    it('rechaza con 400 si el order es inválido (evita inyección en filtros)', async () => {
        const evil = 'x,id.neq.0';
        const res = await POST(callback(officialBody(evil)));
        expect(res.status).toBe(400);
        expect(db.updates).toHaveLength(0);
    });

    it('ignora callbacks cuyo status no es `paid`', async () => {
        const res = await POST(callback(officialBody('A1B2C3D4', { status: 'failed' })));
        expect(res.status).toBe(200);
        expect(db.updates).toHaveLength(0);
    });

    it('es idempotente si la orden ya fue confirmada', async () => {
        db.order!.status = 'deposit_paid';
        const res = await POST(callback(officialBody('A1B2C3D4')));
        expect(res.status).toBe(200);
        expect((await res.json()).message).toBe('Already processed');
        expect(db.updates).toHaveLength(0);
    });

    it('no confirma si el monto no coincide con el cobro registrado', async () => {
        const res = await POST(callback(officialBody('A1B2C3D4', { amount: 1 })));
        expect(res.status).toBe(200);
        expect((await res.json()).warning).toContain('Amount mismatch');
        expect(db.updates).toHaveLength(0);
    });

    it('responde 200 sin cambios si la orden no existe (evita reintentos)', async () => {
        db.order = null;
        const res = await POST(callback(officialBody('A1B2C3D4')));
        expect(res.status).toBe(200);
        expect(db.updates).toHaveLength(0);
    });

    it('rechaza en producción un hash firmado con las credenciales sandbox públicas', async () => {
        vi.stubEnv('NODE_ENV', 'production');
        const res = await POST(callback(officialBody('A1B2C3D4')));
        expect(res.status).toBe(503);

        // También con credenciales propias configuradas: la firma sandbox no coincide
        vi.stubEnv('PIXELPAY_KEY', 'FH0000000');
        vi.stubEnv('PIXELPAY_SECRET', 'own-secret');
        vi.stubEnv('PIXELPAY_ENV', 'live');
        const res2 = await POST(callback(officialBody('A1B2C3D4')));
        expect(res2.status).toBe(403);
        expect(db.updates).toHaveLength(0);
    });

    it('no avanza un pedido por transferencia (sin cobro pixelpay registrado)', async () => {
        db.payment = null;
        const res = await POST(callback(officialBody('A1B2C3D4')));
        expect((await res.json()).warning).toContain('No PixelPay payment');
        expect(db.updates).toHaveLength(0);
        expect(db.order!.status).toBe('pending_payment_50');
    });

    it.each([undefined, '', 'abc', null])('rechaza con 400 si el monto es %s', async (amount) => {
        const res = await POST(callback(officialBody('A1B2C3D4', { amount })));
        expect(res.status).toBe(400);
        expect(db.updates).toHaveLength(0);
    });

    it('no confirma el mismo número en otra moneda', async () => {
        const res = await POST(callback(officialBody('A1B2C3D4', { currency: 'NIO' })));
        expect((await res.json()).warning).toContain('Currency mismatch');
        expect(db.updates).toHaveLength(0);
    });

    it('no confirma un cobro rechazado por el admin', async () => {
        db.payment!.status = 'rejected';
        const res = await POST(callback(officialBody('A1B2C3D4')));
        expect((await res.json()).warning).toContain('not pending');
        expect(db.updates).toHaveLength(0);
    });

    it('si falla la verificación del pago, el pedido no avanza y se pide reintento', async () => {
        db.failUpdate = 'payments';
        const res = await POST(callback(officialBody('A1B2C3D4')));
        expect(res.status).toBe(500);
        expect(db.order!.status).toBe('pending_payment_50');
        expect(sendEmail).not.toHaveBeenCalled();
    });

    it('si falla el avance del pedido, el reintento lo completa', async () => {
        db.failUpdate = 'orders';
        expect((await POST(callback(officialBody('A1B2C3D4')))).status).toBe(500);
        expect(db.payment!.status).toBe('verified');
        expect(db.order!.status).toBe('pending_payment_50');

        db.failUpdate = null;
        expect((await POST(callback(officialBody('A1B2C3D4')))).status).toBe(200);
        expect(db.order!.status).toBe('deposit_paid');
        expect(sendEmail).toHaveBeenCalledTimes(1);
    });
});
