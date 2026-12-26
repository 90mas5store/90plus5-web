import { describe, it, expect, vi, afterEach } from 'vitest';
import { 
    generatePixelPaySignature, 
    buildPixelPayHostedUrl, 
    verifyPixelPayPaymentHash,
    getPixelPayAppUrl,
    parsePixelPayCallback
} from '@/lib/pixelpay/client';
import {
    PIXELPAY_CONFIG,
    PIXELPAY_SANDBOX_CREDENTIALS,
    getPixelPayCredentials,
    isPixelPayConfigured,
} from '@/lib/pixelpay/config';
import { createHash } from 'crypto';

describe('PixelPay Integration Client', () => {
    it('generates a valid HMAC SHA3-512 signature', () => {
        const appKey = '1234567890';
        const orderId = 'ORD-TEST-001';
        const appUrl = 'https://90mas5.store';
        const secretKey = '@s4ndb0x-abcd-1234-n1l4-p1x3l';

        const signature = generatePixelPaySignature(appKey, orderId, appUrl, secretKey);

        expect(typeof signature).toBe('string');
        // SHA3-512 hex digest is 128 characters long
        expect(signature.length).toBe(128);
        expect(/^[a-f0-9]{128}$/.test(signature)).toBe(true);
    });

    it('builds a complete PixelPay Hosted URL with required query parameters', () => {
        const urlString = buildPixelPayHostedUrl({
            orderId: 'ORD-999',
            amount: 1500.5,
            currency: 'HNL',
            customer: {
                name: 'Carlos Mendoza',
                email: 'carlos@example.com',
                phone: '+50499887766',
            },
            paymentType: 'deposit',
        });

        const url = new URL(urlString);
        expect(url.origin + url.pathname).toBe(PIXELPAY_CONFIG.sandboxEndpoint);
        expect(url.searchParams.get('_key')).toBe(PIXELPAY_SANDBOX_CREDENTIALS.key);
        expect(url.searchParams.get('_order_id')).toBe('ORD-999');
        expect(url.searchParams.get('_amount')).toBe('1500.50');
        expect(url.searchParams.get('_currency')).toBe('HNL');
        expect(url.searchParams.get('_first_name')).toBe('Carlos');
        expect(url.searchParams.get('_last_name')).toBe('Mendoza');
        expect(url.searchParams.get('_email')).toBe('carlos@example.com');
        expect(url.searchParams.get('_phone')).toBe('+50499887766');
        expect(url.searchParams.get('_client_signature')).toBeDefined();
        expect(url.searchParams.get('_complete')).toContain('/checkout/done');
        expect(url.searchParams.get('_cancel')).toContain('/checkout');
        expect(url.searchParams.get('_callback')).toContain('/api/checkout/pixelpay/webhook');
    });

    it('correctly verifies a valid paymentHash', () => {
        const orderId = 'ORD-HASH-123';
        const chain = [orderId, PIXELPAY_SANDBOX_CREDENTIALS.key, PIXELPAY_SANDBOX_CREDENTIALS.secret].join('|');
        const validHash = createHash('md5').update(chain).digest('hex');

        expect(verifyPixelPayPaymentHash(validHash, orderId)).toBe(true);
        expect(verifyPixelPayPaymentHash(validHash.toUpperCase(), orderId)).toBe(true); // Case-insensitive
    });

    it('rejects an invalid paymentHash', () => {
        expect(verifyPixelPayPaymentHash('invalid_hash_value_123', 'ORD-HASH-123')).toBe(false);
        expect(verifyPixelPayPaymentHash('', 'ORD-HASH-123')).toBe(false);
    });

    it('matches the official documentation signature example (ORDER-8888)', () => {
        const signature = generatePixelPaySignature(
            '1234567890',
            'ORDER-8888',
            'https://pixelpay.dev',
            '@s4ndb0x-abcd-1234-n1l4-p1x3l'
        );
        // La documentación muestra el resultado abreviado: `688084a6...e852ee2a`
        expect(signature.startsWith('688084a6')).toBe(true);
        expect(signature.endsWith('e852ee2a')).toBe(true);
    });

    it('signs with the PixelPay platform domain (app_url), not the store URL', () => {
        const url = new URL(buildPixelPayHostedUrl({
            orderId: 'ORD-SIGN-1',
            amount: 1,
            customer: { name: 'Ana Lopez', email: 'ana@example.com' },
        }));
        const expected = generatePixelPaySignature(
            PIXELPAY_SANDBOX_CREDENTIALS.key,
            'ORD-SIGN-1',
            getPixelPayAppUrl(),
            PIXELPAY_SANDBOX_CREDENTIALS.secret
        );
        expect(getPixelPayAppUrl()).toBe(new URL(PIXELPAY_CONFIG.sandboxEndpoint).origin);
        expect(url.searchParams.get('_client_signature')).toBe(expected);
    });

    it('parses the official _callback payload format', () => {
        const parsed = parsePixelPayCallback({
            ref: '4oRJCUc0',
            uuid: 'P-a039903a-449c-4911-bf43-85b776284e97',
            status: 'paid',
            amount: 1,
            order: '4oRJCUc0',
            payment_hash: '0b3de9ea8cd10f2494360bfc136c77e6',
            card_issuer: 'BAC Credomatic',
            authorization_id: 'AUTH-123456',
            card_brand: 'visa',
        });
        expect(parsed).toEqual({
            orderId: '4oRJCUc0',
            paymentHash: '0b3de9ea8cd10f2494360bfc136c77e6',
            status: 'paid',
            paymentUuid: 'P-a039903a-449c-4911-bf43-85b776284e97',
            amount: 1,
            currency: null,
            cardIssuer: 'BAC Credomatic',
            authorizationId: 'AUTH-123456',
            cardBrand: 'visa',
        });
    });
});

describe('PixelPay credentials', () => {
    const setEnv = (env: { node: string; key?: string; secret?: string; mode?: string }) => {
        vi.stubEnv('NODE_ENV', env.node);
        vi.stubEnv('PIXELPAY_KEY', env.key ?? '');
        vi.stubEnv('PIXELPAY_SECRET', env.secret ?? '');
        vi.stubEnv('PIXELPAY_ENV', env.mode ?? '');
    };
    const own = { key: 'FH0000000', secret: 'own-secret' };
    const sandbox = PIXELPAY_SANDBOX_CREDENTIALS;

    afterEach(() => vi.unstubAllEnvs());

    it('usa el sandbox público solo fuera de producción', () => {
        setEnv({ node: 'development' });
        expect(getPixelPayCredentials()).toEqual(sandbox);
        setEnv({ node: 'production', mode: 'live' });
        expect(getPixelPayCredentials()).toBeNull();
    });

    it.each([
        ['ambas sandbox', { ...sandbox, mode: 'live' }],
        ['clave sandbox', { key: sandbox.key, secret: own.secret, mode: 'live' }],
        ['secreto sandbox', { key: own.key, secret: sandbox.secret, mode: 'live' }],
        ['sin secreto', { key: own.key, mode: 'live' }],
        ['sin clave', { secret: own.secret, mode: 'live' }],
        ['ambiente sandbox', { ...own, mode: 'sandbox' }],
        ['ambiente sin definir', { ...own }],
    ])('en producción falla cerrado: %s', (_label, env) => {
        setEnv({ node: 'production', ...env });
        expect(isPixelPayConfigured()).toBe(false);
        const forged = createHash('md5').update(['A1B2C3D4', sandbox.key, sandbox.secret].join('|')).digest('hex');
        expect(verifyPixelPayPaymentHash(forged, 'A1B2C3D4')).toBe(false);
        expect(() => buildPixelPayHostedUrl({
            orderId: 'A1B2C3D4', amount: 1, customer: { name: 'Ana', email: 'ana@example.com' },
        })).toThrow();
    });

    it('en producción acepta credenciales propias en vivo', () => {
        setEnv({ node: 'production', ...own, mode: 'live' });
        expect(getPixelPayCredentials()).toEqual(own);
    });
});
