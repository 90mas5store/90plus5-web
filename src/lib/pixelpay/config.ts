/**
 * PixelPay Configuration
 *
 * En producción son obligatorias PIXELPAY_KEY, PIXELPAY_SECRET y PIXELPAY_ENV=live.
 * Las credenciales sandbox son públicas (documentación oficial de PixelPay): cualquiera puede
 * firmar con ellas, por lo que solo se aceptan fuera de producción.
 */

export interface PixelPayCredentials {
    key: string;
    secret: string;
}

export const PIXELPAY_SANDBOX_CREDENTIALS: Readonly<PixelPayCredentials> = {
    key: '1234567890',
    secret: '@s4ndb0x-abcd-1234-n1l4-p1x3l',
};

function isLiveEnv(): boolean {
    const env = (process.env.PIXELPAY_ENV || '').trim().toLowerCase();
    return env === 'live' || env === 'production';
}

export const PIXELPAY_CONFIG = {
    env: (process.env.PIXELPAY_ENV || 'sandbox').trim().toLowerCase() as 'sandbox' | 'live' | 'production',
    
    // Hosted Checkout Endpoints
    sandboxEndpoint: 'https://pixelpay.app/api/v2/transaction/hosted/sandbox',
    productionEndpoint: process.env.PIXELPAY_ENDPOINT || 'https://pixelpay.app/api/v2/transaction/hosted/other',
    
    // Dominio de la plataforma PixelPay del comercio (`app_url` en la firma de seguridad).
    // Si no se define, se deriva del origen del endpoint Hosted activo.
    appUrl: process.env.PIXELPAY_APP_URL || '',

    // Status / Direct API Endpoint
    apiEndpoint: isLiveEnv()
        ? 'https://pixelpay.app'
        : 'https://pixelpay.dev',
};

/**
 * Devuelve las credenciales utilizables o `null` si no las hay (falla cerrado).
 * En producción rechaza las credenciales sandbox públicas y el ambiente sandbox,
 * donde una tarjeta de prueba generaría un callback "paid" válido.
 */
export function getPixelPayCredentials(): PixelPayCredentials | null {
    const key = (process.env.PIXELPAY_KEY || '').trim();
    const secret = (process.env.PIXELPAY_SECRET || '').trim();

    if (process.env.NODE_ENV === 'production') {
        const usesSandbox =
            key === PIXELPAY_SANDBOX_CREDENTIALS.key || secret === PIXELPAY_SANDBOX_CREDENTIALS.secret;
        return key && secret && isLiveEnv() && !usesSandbox ? { key, secret } : null;
    }

    if (!key && !secret) return { ...PIXELPAY_SANDBOX_CREDENTIALS };
    return key && secret ? { key, secret } : null;
}

export function isPixelPayConfigured(): boolean {
    return getPixelPayCredentials() !== null;
}
