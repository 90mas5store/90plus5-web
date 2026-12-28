// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openToken, sealToken } from '@/lib/security/sealedToken';

beforeEach(() => {
    vi.stubEnv('CUSTOMER_LINK_SECRET', 'clave-de-prueba');
    vi.useFakeTimers();
});
afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
});

describe('enlaces sellados', () => {
    it('devuelve los datos y no deja leerlos en la dirección', () => {
        const token = sealToken('orders-link', { email: 'ana@example.com' }, 60);
        expect(openToken('orders-link', token)).toEqual({ email: 'ana@example.com' });
        expect(Buffer.from(token, 'base64url').toString('latin1')).not.toContain('ana');
        expect(token).toMatch(/^[\w-]+$/);
    });

    it('vence', () => {
        const token = sealToken('orders-link', { email: 'ana@example.com' }, 60);
        vi.advanceTimersByTime(61_000);
        expect(openToken('orders-link', token)).toBeNull();
    });

    it('rechaza lo alterado, de otro propósito, de otra clave o que no es un enlace', () => {
        const token = sealToken('alert-confirm', { email: 'ana@example.com' }, 60);
        const bytes = Buffer.from(token, 'base64url');
        bytes[bytes.length - 1] ^= 1;
        expect(openToken('alert-confirm', bytes.toString('base64url'))).toBeNull();
        expect(openToken('orders-session', token)).toBeNull();
        for (const bad of [undefined, null, '', 'abc', 42, 'a'.repeat(3000)]) expect(openToken('alert-confirm', bad)).toBeNull();
        vi.stubEnv('CUSTOMER_LINK_SECRET', 'otra');
        expect(openToken('alert-confirm', token)).toBeNull();
    });
});
