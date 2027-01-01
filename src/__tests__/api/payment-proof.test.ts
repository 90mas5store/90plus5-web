import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const mockGetAdminUser = vi.fn();
const mockFrom = vi.fn();
const mockStorageFrom = vi.fn();
const mockSign = vi.fn();
const mockUpload = vi.fn();
const mockUpdate = vi.fn();

vi.mock('@/lib/auth/getAdminUser', () => ({ getAdminUser: () => mockGetAdminUser() }));
vi.mock('@/lib/supabase/admin', () => ({
    createAdminClient: () => ({ from: mockFrom, storage: { from: mockStorageFrom } }),
}));
vi.mock('@/lib/rateLimit', () => ({
    checkRateLimit: async () => ({ allowed: true, retryAfterMs: 0 }),
    getClientIp: () => '127.0.0.1',
}));

import { GET } from '@/app/api/admin/payments/[id]/proof/route';
import { POST } from '@/app/api/payments/proof/route';
import { parsePaymentProofRef } from '@/lib/payments/paymentProof';

const ID = '11111111-1111-4111-8111-111111111111';
const LEGACY = `https://x.supabase.co/storage/v1/object/public/products/payment-proofs/${ID}/1.jpg`;
const SIGNED = 'https://x.supabase.co/storage/v1/object/sign/payment-proofs/a?token=t';

const selectReturning = (data: unknown) => {
    const row = { maybeSingle: async () => ({ data, error: null }) };
    return {
        select: () => ({ eq: () => ({ ...row, is: () => row }) }),
        update: mockUpdate,
    };
};
const view = (id = ID) => GET(new NextRequest('http://localhost/api'), { params: Promise.resolve({ id }) });

beforeEach(() => {
    vi.clearAllMocks();
    mockGetAdminUser.mockResolvedValue({ id: 'admin' });
    mockSign.mockResolvedValue({ data: { signedUrl: SIGNED }, error: null });
    mockUpload.mockResolvedValue({ error: null });
    mockUpdate.mockReturnValue({ eq: async () => ({ error: null }) });
    mockStorageFrom.mockReturnValue({ createSignedUrl: mockSign, upload: mockUpload });
});

describe('ver comprobante de pago', () => {
    it('rechaza a quien no es administrador sin consultar nada', async () => {
        mockGetAdminUser.mockResolvedValue(null);
        expect((await view()).status).toBe(401);
        expect(mockFrom).not.toHaveBeenCalled();
        expect(mockStorageFrom).not.toHaveBeenCalled();
    });

    it.each([
        ['nuevo', `${ID}/1.jpg`, 'payment-proofs', `${ID}/1.jpg`],
        ['anterior', LEGACY, 'products', `payment-proofs/${ID}/1.jpg`],
    ])('redirige a un enlace temporal (formato %s)', async (_n, proof_url, bucket, path) => {
        mockFrom.mockReturnValue(selectReturning({ proof_url }));
        const res = await view();
        expect(res.status).toBe(307);
        expect(res.headers.get('location')).toBe(SIGNED);
        expect(res.headers.get('cache-control')).toContain('no-store');
        expect(mockStorageFrom).toHaveBeenCalledWith(bucket);
        expect(mockSign).toHaveBeenCalledWith(path, 60);
    });

    it('responde 400 con id inválido, 404 sin comprobante y 502 si no se puede firmar', async () => {
        expect((await view('x')).status).toBe(400);
        mockFrom.mockReturnValue(selectReturning({ proof_url: null }));
        expect((await view()).status).toBe(404);
        mockFrom.mockReturnValue(selectReturning({ proof_url: `${ID}/1.jpg` }));
        mockSign.mockResolvedValue({ data: null, error: { message: 'no existe' } });
        expect((await view()).status).toBe(502);
    });

    it('no firma URLs externas ni otros archivos', () => {
        expect(parsePaymentProofRef('https://otro.example/1.jpg')).toBeNull();
        expect(parsePaymentProofRef(LEGACY.replace('payment-proofs/', 'banners/'))).toBeNull();
    });
});

describe('subir comprobante de pago', () => {
    it('guarda el archivo en el bucket privado y no devuelve su ubicación', async () => {
        mockFrom.mockReturnValue(
            selectReturning({
                id: ID,
                status: 'pending_payment_50',
                total_amount: 100,
                payments: [{ id: 'p1', status: 'pending', amount: 50, proof_url: null }],
            })
        );
        const form = new Map<string, unknown>([
            ['orderId', ID],
            ['file', { name: 'a.jpg', type: 'image/jpeg', size: 1, arrayBuffer: async () => new ArrayBuffer(1) }],
        ]);
        const request = { headers: new Headers(), formData: async () => form } as unknown as NextRequest;

        const res = await POST(request);

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ success: true });
        expect(mockStorageFrom).toHaveBeenCalledWith('payment-proofs');
        const path = mockUpload.mock.calls[0][0];
        expect(path).toMatch(new RegExp(`^${ID}/\\d+\\.jpg$`));
        expect(mockUpdate).toHaveBeenCalledWith(expect.objectContaining({ proof_url: path }));
    });
});
