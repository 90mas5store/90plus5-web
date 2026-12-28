import crypto from 'crypto';

/**
 * Enlaces y cookies que el cliente recibe pero no puede leer ni cambiar (AES-256-GCM).
 * Cada propósito tiene su propia clave: un enlace de un tipo no sirve para otro.
 */
export type TokenPurpose = 'orders-link' | 'orders-session' | 'alert-confirm' | 'cart-restore';

const IV_BYTES = 12;
const TAG_BYTES = 16;

function keyFor(purpose: TokenPurpose): Buffer {
    const secret = process.env.CUSTOMER_LINK_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!secret) throw new Error('Falta CUSTOMER_LINK_SECRET o SUPABASE_SERVICE_ROLE_KEY para firmar enlaces.');
    return Buffer.from(crypto.hkdfSync('sha256', secret, '', `customer-token:${purpose}`, 32));
}

export function sealToken(purpose: TokenPurpose, data: Record<string, string>, ttlSeconds: number): string {
    const iv = crypto.randomBytes(IV_BYTES);
    const cipher = crypto.createCipheriv('aes-256-gcm', keyFor(purpose), iv);
    const payload = JSON.stringify({ d: data, e: Math.floor(Date.now() / 1000) + ttlSeconds });
    const body = Buffer.concat([cipher.update(payload, 'utf8'), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url');
}

/** Los datos del enlace, o null si venció, fue alterado o es de otro tipo. */
export function openToken(purpose: TokenPurpose, token: unknown): Record<string, string> | null {
    if (typeof token !== 'string' || token.length > 2000) return null;
    const key = keyFor(purpose);
    try {
        const raw = Buffer.from(token, 'base64url');
        if (raw.length <= IV_BYTES + TAG_BYTES) return null;
        const decipher = crypto.createDecipheriv('aes-256-gcm', key, raw.subarray(0, IV_BYTES), { authTagLength: TAG_BYTES });
        decipher.setAuthTag(raw.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));
        const text = Buffer.concat([decipher.update(raw.subarray(IV_BYTES + TAG_BYTES)), decipher.final()]).toString('utf8');
        const { d, e } = JSON.parse(text) as { d: Record<string, string>; e: number };
        return e > Date.now() / 1000 ? d : null;
    } catch {
        return null;
    }
}
