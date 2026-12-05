import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
    getN1coBaseUrl,
    mapHondurasDepartmentCode,
    normalizeHondurasPhone,
    normalizeN1coEnv,
} from '@/lib/n1co/config';
import {
    signN1coChallengeToken,
    verifyN1coChallengeToken,
} from '@/lib/n1co/challengeToken';
import {
    signN1coBalanceToken,
    verifyN1coBalanceToken,
} from '@/lib/n1co/balancePayment';
import {
    clearN1coTokenCache,
    createN1coCharge,
    getN1coAccessToken,
    tokenizeN1coCard,
} from '@/lib/n1co/client';
import {
    detectCardBrand,
    formatCardExpiry,
    formatCardNumber,
    validateN1coCardForm,
} from '@/components/checkout/N1coCardForm';

describe('n1co config helpers', () => {
    it('normalizes environment and selects correct base URL', () => {
        expect(normalizeN1coEnv('sandbox')).toBe('sandbox');
        expect(normalizeN1coEnv('production')).toBe('production');
        expect(normalizeN1coEnv('live')).toBe('production');
        expect(normalizeN1coEnv(undefined)).toBe('sandbox');

        expect(getN1coBaseUrl('sandbox')).toBe('https://api-sandbox.n1co.shop/api/v3');
        expect(getN1coBaseUrl('production')).toBe('https://api.n1co.com/api/v3');
    });

    it('maps Honduras departments to ISO state codes', () => {
        expect(mapHondurasDepartmentCode('Francisco Morazán')).toBe('FM');
        expect(mapHondurasDepartmentCode('Cortés')).toBe('CR');
        expect(mapHondurasDepartmentCode('Atlántida')).toBe('AT');
        expect(mapHondurasDepartmentCode('Desconocido')).toBe('FM');
    });

    it('normalizes Honduras phone numbers to E.164', () => {
        expect(normalizeHondurasPhone('9988-7766')).toBe('+50499887766');
        expect(normalizeHondurasPhone('+504 9988-7766')).toBe('+50499887766');
        expect(normalizeHondurasPhone('50499887766')).toBe('+50499887766');
    });
});

describe('n1co 3DS challenge token', () => {
    const originalSecret = process.env.N1CO_CLIENT_SECRET;

    beforeEach(() => {
        process.env.N1CO_CLIENT_SECRET = 'test-secret-for-hmac-signing';
    });

    afterEach(() => {
        process.env.N1CO_CLIENT_SECRET = originalSecret;
    });

    const samplePayload = {
        orderId: '11111111-2222-3333-4444-555555555555',
        orderNumber: '11111111',
        cardId: 'card-abc-123',
        authenticationId: 'auth-xyz-789',
        amount: 650,
        total: 1300,
        shipping: 0,
        paymentType: 'deposit' as const,
        customer: {
            id: 'cliente@90mas5.store',
            name: 'Carlos Perez',
            email: 'cliente@90mas5.store',
            phoneNumber: '+50499887766',
        },
        billingInfo: {
            countryCode: 'HN',
            stateCode: 'FM',
            zipCode: '11101',
        },
        cardBrand: 'visa',
        cardIssuer: 'BAC',
    };

    it('signs and verifies a valid challenge token', () => {
        const token = signN1coChallengeToken(samplePayload);
        const verified = verifyN1coChallengeToken(token);
        expect(verified).not.toBeNull();
        expect(verified?.orderId).toBe(samplePayload.orderId);
        expect(verified?.cardId).toBe(samplePayload.cardId);
        expect(verified?.authenticationId).toBe(samplePayload.authenticationId);
        expect(verified?.amount).toBe(650);
    });

    it('rejects tampered tokens', () => {
        const token = signN1coChallengeToken(samplePayload);
        const [encoded, sig] = token.split('.');
        const tampered = `${encoded}A.${sig}`;
        expect(verifyN1coChallengeToken(tampered)).toBeNull();
    });

    it('rejects expired tokens', () => {
        const token = signN1coChallengeToken(samplePayload, -1000);
        expect(verifyN1coChallengeToken(token)).toBeNull();
    });

    it('signs and verifies balance installment 3DS tokens and rejects tampering', () => {
        const balanceToken = signN1coBalanceToken({
            orderId: samplePayload.orderId,
            orderNumber: samplePayload.orderNumber,
            paymentId: 'pay-555',
            chargeReference: '11111111-AB123',
            cardId: samplePayload.cardId,
            authenticationId: samplePayload.authenticationId,
            amount: 300,
            customer: samplePayload.customer,
            billingInfo: samplePayload.billingInfo,
            cardBrand: 'mastercard',
            cardIssuer: 'BAC',
        });

        const verified = verifyN1coBalanceToken(balanceToken);
        expect(verified).not.toBeNull();
        expect(verified?.paymentId).toBe('pay-555');
        expect(verified?.amount).toBe(300);

        const [encoded, sig] = balanceToken.split('.');
        expect(verifyN1coBalanceToken(`${encoded}X.${sig}`)).toBeNull();
    });
});

describe('n1co API client', () => {
    const originalEnv = { ...process.env };
    const fetchMock = vi.fn();

    beforeEach(() => {
        clearN1coTokenCache();
        process.env.N1CO_ENV = 'sandbox';
        process.env.N1CO_CLIENT_ID = 'test-client-id';
        process.env.N1CO_CLIENT_SECRET = 'test-client-secret';
        vi.stubGlobal('fetch', fetchMock);
        fetchMock.mockReset();
    });

    afterEach(() => {
        process.env = { ...originalEnv };
        vi.unstubAllGlobals();
    });

    it('fetches and caches OAuth2 bearer token', async () => {
        fetchMock.mockResolvedValueOnce({
            ok: true,
            status: 200,
            json: async () => ({
                tokenType: 'Bearer',
                accessToken: 'jwt-token-1',
                expiresIn: 3598,
            }),
        });

        const t1 = await getN1coAccessToken();
        const t2 = await getN1coAccessToken();

        expect(t1).toBe('jwt-token-1');
        expect(t2).toBe('jwt-token-1');
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('tokenizes a card and creates a 3DS charge', async () => {
        fetchMock
            .mockResolvedValueOnce({
                ok: true,
                status: 200,
                json: async () => ({
                    tokenType: 'Bearer',
                    accessToken: 'jwt-token-2',
                    expiresIn: 3598,
                }),
            })
            .mockResolvedValueOnce({
                ok: true,
                status: 200,
                json: async () => ({
                    id: 'card-token-999',
                    type: 'card',
                    bin: { brand: 'visa', issuerName: 'TEST BANK', countryCode: 'HN' },
                    success: true,
                    message: 'ok',
                }),
            })
            .mockResolvedValueOnce({
                ok: true,
                status: 200,
                json: async () => ({
                    status: 'AUTHENTICATION_REQUIRED',
                    message: 'El pago requiere autenticación 3DS',
                    error: null,
                    authentication: {
                        id: 'auth-id-123',
                        url: 'https://front-3ds-sandbox.n1co.com/authentication/auth-id-123',
                    },
                    order: null,
                }),
            });

        const pm = await tokenizeN1coCard({
            customer: {
                id: 'cust-1',
                name: 'Test User',
                email: 'test@90mas5.store',
                phoneNumber: '+50499887766',
            },
            card: {
                number: '4000 0566 5566 5556',
                cardHolder: 'Test User',
                expirationMonth: '12',
                expirationYear: '29',
                cvv: '123',
            },
        });

        expect(pm.id).toBe('card-token-999');

        const charge = await createN1coCharge({
            customer: {
                id: 'cust-1',
                name: 'Test User',
                email: 'test@90mas5.store',
                phoneNumber: '+50499887766',
            },
            order: {
                id: 'ORD001',
                amount: 850.5,
                name: 'Pedido #ORD001',
                description: 'Anticipo 50%',
            },
            cardId: pm.id!,
            authenticationId: null,
            billingInfo: { countryCode: 'HN', stateCode: 'FM', zipCode: '11101' },
        });

        expect(charge.status).toBe('AUTHENTICATION_REQUIRED');
        expect(charge.authentication?.id).toBe('auth-id-123');
    });
});

describe('N1coCardForm helpers', () => {
    it('formats card number, expiry, and detects brand', () => {
        expect(formatCardNumber('4000056655665556')).toBe('4000 0566 5566 5556');
        expect(formatCardExpiry('1229')).toBe('12/29');
        expect(detectCardBrand('4000056655665556')).toBe('VISA');
        expect(detectCardBrand('5200000000001005')).toBe('MASTERCARD');
    });

    it('validates card form data', () => {
        const okErrors = validateN1coCardForm({
            number: '5200 0000 0000 1005',
            cardHolder: 'JUAN PEREZ',
            expiry: '12/29',
            cvv: '111',
        });
        expect(Object.keys(okErrors)).toHaveLength(0);

        const badErrors = validateN1coCardForm({
            number: '123',
            cardHolder: 'A',
            expiry: '13/20',
            cvv: '1',
        });
        expect(badErrors.number).toBeDefined();
        expect(badErrors.cardHolder).toBeDefined();
        expect(badErrors.expiry).toBeDefined();
        expect(badErrors.cvv).toBeDefined();
    });
});
