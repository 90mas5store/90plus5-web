import { createHmac, timingSafeEqual } from 'crypto';

const PURPOSE = 'refresh-store';

/** Firma con una clave que ya comparten todas las copias del admin: no hay que configurar nada más. */
export function createRefreshSignature(): string | null {
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    return key ? createHmac('sha256', key).update(PURPOSE).digest('base64url') : null;
}

export function isRefreshSignature(received: string | null): boolean {
    const expected = createRefreshSignature();
    if (!expected || !received) return false;
    const a = Buffer.from(expected);
    const b = Buffer.from(received);
    return a.length === b.length && timingSafeEqual(a, b);
}
