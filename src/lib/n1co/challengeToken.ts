import { createHmac, timingSafeEqual } from 'crypto';
import { getN1coConfig } from './config';
import type { N1coBillingInfo, N1coCustomer } from './client';

export interface N1coChallengePayload {
    orderId: string;
    orderNumber: string;
    cardId: string;
    authenticationId: string;
    amount: number;
    total: number;
    shipping: number;
    paymentType: 'deposit' | 'full';
    customer: N1coCustomer;
    billingInfo: N1coBillingInfo;
    cardBrand?: string | null;
    cardIssuer?: string | null;
    exp: number;
}

const CHALLENGE_TTL_MS = 15 * 60 * 1000; // 15 minutos

function getSigningSecret(): string {
    const cfg = getN1coConfig();
    if (!cfg.clientSecret) {
        throw new Error('N1CO_CLIENT_SECRET is required for signing 3DS challenge tokens');
    }
    return `n1co-3ds-challenge:${cfg.clientSecret}`;
}

export function signN1coChallengeToken(
    payload: Omit<N1coChallengePayload, 'exp'>,
    ttlMs = CHALLENGE_TTL_MS
): string {
    const fullPayload: N1coChallengePayload = {
        ...payload,
        exp: Date.now() + ttlMs,
    };
    const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
    const signature = createHmac('sha256', getSigningSecret()).update(encoded).digest('base64url');
    return `${encoded}.${signature}`;
}

export function verifyN1coChallengeToken(token: string): N1coChallengePayload | null {
    if (typeof token !== 'string' || !token.includes('.')) return null;

    const parts = token.split('.');
    if (parts.length !== 2) return null;

    const [encoded, providedSig] = parts;
    if (!encoded || !providedSig) return null;

    try {
        const expectedSig = createHmac('sha256', getSigningSecret()).update(encoded).digest('base64url');
        const expectedBuf = Buffer.from(expectedSig, 'utf8');
        const providedBuf = Buffer.from(providedSig, 'utf8');

        if (expectedBuf.length !== providedBuf.length || !timingSafeEqual(expectedBuf, providedBuf)) {
            return null;
        }

        const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as N1coChallengePayload;
        if (!parsed || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
            return null;
        }
        if (!parsed.orderId || !parsed.cardId || !parsed.authenticationId) {
            return null;
        }
        return parsed;
    } catch {
        return null;
    }
}
