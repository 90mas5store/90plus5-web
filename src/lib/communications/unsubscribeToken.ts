import crypto from 'crypto';
import { INFO_ROUTES } from '@/lib/config/routes';
import { EMAIL_SITE_URL } from '@/lib/config/site';

function getSigningSecret(): string {
    const secret =
        process.env.EMAIL_UNSUBSCRIBE_SECRET ||
        process.env.SUPABASE_SERVICE_ROLE_KEY ||
        process.env.RESEND_API_KEY;

    if (!secret) {
        throw new Error('No hay clave configurada para firmar enlaces de baja de correo.');
    }

    return secret;
}

export function normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
}

export function createUnsubscribeToken(email: string): string {
    const normalized = normalizeEmail(email);
    return crypto
        .createHmac('sha256', getSigningSecret())
        .update(`unsubscribe:${normalized}`)
        .digest('base64url');
}

export function verifyUnsubscribeToken(email: string, token: string): boolean {
    if (!email || !token) return false;
    try {
        const expected = createUnsubscribeToken(email);
        const expectedBuf = Buffer.from(expected, 'utf8');
        const receivedBuf = Buffer.from(token.trim(), 'utf8');
        if (expectedBuf.length !== receivedBuf.length) return false;
        return crypto.timingSafeEqual(expectedBuf, receivedBuf);
    } catch {
        return false;
    }
}

export function buildUnsubscribeUrl(email: string, campaignId?: string | null): string {
    const normalized = normalizeEmail(email);
    const token = createUnsubscribeToken(normalized);
    const params = new URLSearchParams({
        email: normalized,
        token,
    });
    if (campaignId) {
        params.set('c', campaignId);
    }
    return `${EMAIL_SITE_URL}${INFO_ROUTES.unsubscribe}?${params.toString()}`;
}
