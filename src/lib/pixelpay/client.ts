import { createHmac, createHash, timingSafeEqual } from 'crypto';
import { PIXELPAY_CONFIG, getPixelPayCredentials } from './config';
import { SITE_URL } from '@/lib/config/site';

export interface PixelPayCustomer {
    name: string;
    email: string;
    phone?: string;
    address?: string;
    city?: string;
    state?: string;
    country?: string;
}

export interface PixelPayHostedOrderParams {
    orderId: string;
    amount: number;
    currency?: 'HNL' | 'USD';
    customer: PixelPayCustomer;
    paymentType?: 'deposit' | 'full';
    shippingAmount?: number;
    returnUrl?: string;
    cancelUrl?: string;
    callbackUrl?: string;
}

/**
 * Genera la firma criptográfica HMAC-SHA3-512 requerida por PixelPay Hosted Payment.
 * Formato: hash_hmac("sha3-512", app_key|order_id|app_url, secret_key)
 */
export function generatePixelPaySignature(appKey: string, orderId: string, appUrl: string, secretKey: string): string {
    const message = [appKey, orderId, appUrl].join('|');
    return createHmac('sha3-512', secretKey).update(message).digest('hex');
}

/**
 * Devuelve el endpoint Hosted activo según el ambiente configurado.
 */
export function getPixelPayHostedEndpoint(): string {
    const isProd = PIXELPAY_CONFIG.env === 'live' || PIXELPAY_CONFIG.env === 'production';
    return isProd ? PIXELPAY_CONFIG.productionEndpoint : PIXELPAY_CONFIG.sandboxEndpoint;
}

/**
 * Dominio de la plataforma PixelPay del comercio (`app_url`) usado en la firma.
 * Según la documentación oficial es el dominio de PixelPay (ej. `https://pixelpay.app`),
 * NO la URL de la tienda.
 */
export function getPixelPayAppUrl(): string {
    const raw = PIXELPAY_CONFIG.appUrl || new URL(getPixelPayHostedEndpoint()).origin;
    return raw.replace(/\/$/, '');
}

/** Tiempo máximo de espera al crear un cobro en PixelPay. */
const HOSTED_REQUEST_TIMEOUT_MS = 15_000;

/** PixelPay no creó el cobro (rechazo, bloqueo o respuesta inesperada). */
export class PixelPayCheckoutError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'PixelPayCheckoutError';
    }
}

/**
 * Campos del Hosted Checkout de PixelPay, con la firma criptográfica.
 * Solo para el servidor: la firma NO cubre `_amount` ni `_currency`, así que quien la tenga puede
 * pagar menos por el mismo pedido y obtener un `paymentHash` válido.
 */
function buildHostedFields(params: PixelPayHostedOrderParams): URLSearchParams {
    const credentials = getPixelPayCredentials();
    if (!credentials) throw new Error('PixelPay no está configurado');

    const siteUrl = SITE_URL;

    // Separar nombre y apellido del cliente
    const nameParts = params.customer.name.trim().split(/\s+/);
    const firstName = nameParts[0] || 'Cliente';
    const lastName = nameParts.slice(1).join(' ') || 'General';

    // Generar firma de seguridad (app_key|order_id|app_url)
    const signature = generatePixelPaySignature(
        credentials.key,
        params.orderId,
        getPixelPayAppUrl(),
        credentials.secret
    );

    const formattedAmount = params.amount.toFixed(2);
    const currency = params.currency || 'HNL';

    const completeUrl = params.returnUrl || `${siteUrl}/checkout/done?orderId=${encodeURIComponent(params.orderId)}&metodo=tarjeta&status=success`;
    const cancelUrl = params.cancelUrl || `${siteUrl}/checkout?cancelled=1&orderId=${encodeURIComponent(params.orderId)}`;
    const callbackUrl = params.callbackUrl || `${siteUrl}/api/checkout/pixelpay/webhook`;

    const queryParams = new URLSearchParams({
        _key: credentials.key,
        _client_signature: signature,
        _order_id: params.orderId,
        _amount: formattedAmount,
        _currency: currency,
        _first_name: firstName,
        _last_name: lastName,
        _email: params.customer.email,
        _complete: completeUrl,
        _cancel: cancelUrl,
        _callback: callbackUrl,
    });

    if (params.customer.phone) {
        queryParams.set('_phone', params.customer.phone);
    }
    if (params.customer.address) {
        queryParams.set('_address', params.customer.address.slice(0, 120));
    }
    if (params.customer.city) {
        queryParams.set('_city', params.customer.city.slice(0, 120));
    }
    if (params.customer.state) {
        queryParams.set('_state', params.customer.state.slice(0, 120));
    }
    if (params.customer.country) {
        queryParams.set('_country', params.customer.country);
    }
    if (params.shippingAmount !== undefined) {
        queryParams.set('_shipping_amount', params.shippingAmount.toFixed(2));
    }

    return queryParams;
}

/**
 * Crea el cobro desde el servidor (modo JSON) y devuelve la URL del checkout para redirigir al cliente.
 * Nunca se debe volver a armar una URL firmada para el navegador, ni como respaldo si esto falla.
 */
export async function createPixelPayHostedCheckout(params: PixelPayHostedOrderParams): Promise<string> {
    const fields = buildHostedFields(params);
    fields.set('json', 'true');

    let status: number;
    let result: { success?: unknown; url?: unknown; errors?: unknown } | null;
    try {
        const response = await fetch(getPixelPayHostedEndpoint(), {
            method: 'POST',
            headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
            body: fields.toString(),
            redirect: 'error',
            cache: 'no-store',
            signal: AbortSignal.timeout(HOSTED_REQUEST_TIMEOUT_MS),
        });
        status = response.status;
        result = await response.json().catch(() => null);
    } catch (err) {
        throw new PixelPayCheckoutError(`Sin respuesta de PixelPay: ${err instanceof Error ? err.message : 'error de red'}`);
    }

    if (status !== 200 || result?.success !== true) {
        // Un 403 en HTML suele ser el bloqueo antibots de PixelPay a la IP del servidor
        const detail = result?.errors ? JSON.stringify(result.errors) : 'respuesta no válida';
        throw new PixelPayCheckoutError(`PixelPay no creó el cobro (HTTP ${status}): ${detail}`);
    }

    if (typeof result.url !== 'string' || !result.url.startsWith('https://')) {
        throw new PixelPayCheckoutError('PixelPay no devolvió una URL de cobro válida');
    }
    return result.url;
}

/**
 * Valida el paymentHash retornado por PixelPay en el redirect o webhook.
 * Según la especificación oficial del SDK de PixelPay:
 * MD5(order_id|auth_key|secret_key) === paymentHash
 */
export function verifyPixelPayPaymentHash(hash: string, orderId: string): boolean {
    if (typeof hash !== 'string' || typeof orderId !== 'string' || !hash || !orderId) return false;
    const credentials = getPixelPayCredentials();
    if (!credentials) return false;
    const chain = [orderId, credentials.key, credentials.secret].join('|');
    const expected = Buffer.from(createHash('md5').update(chain).digest('hex'));
    const received = Buffer.from(hash.toLowerCase());
    // Comparación en tiempo constante para evitar ataques de timing
    return expected.length === received.length && timingSafeEqual(expected, received);
}

export interface PixelPayCallbackData {
    orderId: string | null;
    paymentHash: string | null;
    status: string | null;
    paymentUuid: string | null;
    amount: number | null;
    currency: string | null;
    cardIssuer?: string | null;
    authorizationId?: string | null;
    cardBrand?: string | null;
}

/**
 * Normaliza el cuerpo del webhook `_callback` de PixelPay Hosted Payment.
 * Formato oficial: { order, ref, uuid, status: "paid", amount, payment_hash, authorization_id, card_issuer, card_brand, ... }
 */
export function parsePixelPayCallback(payload: Record<string, unknown>): PixelPayCallbackData {
    const str = (v: unknown) => (typeof v === 'string' && v.trim() !== '' ? v.trim() : typeof v === 'number' ? String(v) : null);
    const amountRaw = payload.amount;
    const amount = typeof amountRaw === 'number' ? amountRaw : typeof amountRaw === 'string' && amountRaw.trim() !== '' ? Number(amountRaw) : NaN;

    return {
        orderId: str(payload.order) ?? str(payload.ref) ?? str(payload._order_id) ?? str(payload.order_id),
        paymentHash: str(payload.payment_hash) ?? str(payload.paymentHash),
        status: str(payload.status)?.toLowerCase() ?? null,
        paymentUuid: str(payload.uuid),
        amount: Number.isFinite(amount) ? amount : null,
        currency: str(payload.currency)?.toUpperCase() ?? null,
        cardIssuer: str(payload.card_issuer),
        authorizationId: str(payload.authorization_id) ?? str(payload.auth_code) ?? str(payload.transaction_id),
        cardBrand: str(payload.card_brand),
    };
}
