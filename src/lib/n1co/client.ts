import { getN1coConfig } from './config';

export interface N1coCustomer {
    id: string;
    name: string;
    email: string;
    phoneNumber: string;
}

export interface N1coCardInput {
    number: string;
    cardHolder: string;
    expirationMonth: string;
    expirationYear: string;
    cvv: string;
    singleUse?: boolean;
}

export interface N1coBinInfo {
    brand: string | null;
    issuerName: string | null;
    countryCode: string | null;
}

export interface N1coPaymentMethodResponse {
    id: string | null;
    type: string | null;
    bin: N1coBinInfo | null;
    success: boolean;
    message: string | null;
}

export interface N1coBillingInfo {
    countryCode: string;
    stateCode: string;
    zipCode: string;
}

export interface N1coChargeOrderInput {
    id: string;
    amount: number;
    description: string;
    name: string;
}

export interface N1coChargeRequest {
    customer: N1coCustomer;
    order: N1coChargeOrderInput;
    cardId: string;
    authenticationId?: string | null;
    billingInfo?: N1coBillingInfo;
    locationCode?: string | null;
    metadata?: Array<{ name: string; value: string }>;
}

export interface N1coChargeError {
    code: string | null;
    message: string | null;
    title: string | null;
    detail: string | null;
}

export interface N1coAuthenticationResult {
    url: string | null;
    id: string | null;
}

export interface N1coCheckoutOrder {
    id: string | null;
    reference: string | null;
    amount: number;
    captureAmount: number | null;
    currency: string | null;
    authorizationCode: string | null;
}

export interface N1coChargeResponse {
    status: string | null;
    message: string | null;
    error: N1coChargeError | null;
    authentication: N1coAuthenticationResult | null;
    order: N1coCheckoutOrder | null;
    createdAt?: string;
}

export interface N1coRefundResponse {
    orderId: string | null;
    status: string | null;
    success: boolean;
    message: string | null;
}

export class N1coApiError extends Error {
    status: number;
    code: string | null;

    constructor(message: string, status = 500, code: string | null = null) {
        super(message);
        this.name = 'N1coApiError';
        this.status = status;
        this.code = code;
    }
}

interface CachedToken {
    accessToken: string;
    expiresAt: number;
    cacheKey: string;
}

let cachedToken: CachedToken | null = null;

export function clearN1coTokenCache(): void {
    cachedToken = null;
}

function extractApiErrorMessage(data: unknown, fallback: string): { message: string; code: string | null } {
    if (!data || typeof data !== 'object') {
        return { message: fallback, code: null };
    }
    const obj = data as Record<string, unknown>;

    if (obj.error && typeof obj.error === 'object') {
        const errObj = obj.error as Record<string, unknown>;
        const msg =
            (typeof errObj.detail === 'string' && errObj.detail.trim()) ||
            (typeof errObj.message === 'string' && errObj.message.trim()) ||
            (typeof errObj.title === 'string' && errObj.title.trim()) ||
            null;
        const code = typeof errObj.code === 'string' ? errObj.code : null;
        if (msg) return { message: msg, code };
    }

    if (obj.errors && typeof obj.errors === 'object') {
        const firstFieldErrors = Object.values(obj.errors as Record<string, unknown[]>).find(
            (arr) => Array.isArray(arr) && arr.length > 0 && typeof arr[0] === 'string'
        );
        if (firstFieldErrors && typeof firstFieldErrors[0] === 'string') {
            return { message: firstFieldErrors[0], code: 'VALIDATION_ERROR' };
        }
    }

    const msg =
        (typeof obj.message === 'string' && obj.message.trim()) ||
        (typeof obj.title === 'string' && obj.title.trim()) ||
        fallback;

    return { message: msg, code: null };
}

/**
 * Obtiene un Bearer accessToken vía OAuth2 Client Credentials (con caché en memoria).
 */
export async function getN1coAccessToken(forceRefresh = false): Promise<string> {
    const config = getN1coConfig();
    if (!config.clientId || !config.clientSecret) {
        throw new N1coApiError('El pago con tarjeta no está disponible en este momento.', 500, 'NOT_CONFIGURED');
    }

    const cacheKey = `${config.baseUrl}:${config.clientId}`;
    const now = Date.now();
    if (!forceRefresh && cachedToken && cachedToken.cacheKey === cacheKey && cachedToken.expiresAt > now + 60_000) {
        return cachedToken.accessToken;
    }

    const res = await fetch(`${config.baseUrl}/Token`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
        },
        body: JSON.stringify({
            clientId: config.clientId,
            clientSecret: config.clientSecret,
        }),
        cache: 'no-store',
    });

    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.accessToken) {
        const { message, code } = extractApiErrorMessage(data, 'No se pudo conectar con la pasarela de pagos.');
        throw new N1coApiError(message, res.status || 502, code || 'AUTH_FAILED');
    }

    const expiresInSeconds = typeof data.expiresIn === 'number' && data.expiresIn > 0 ? data.expiresIn : 3000;
    cachedToken = {
        accessToken: data.accessToken,
        expiresAt: now + expiresInSeconds * 1000,
        cacheKey,
    };

    return data.accessToken;
}

async function n1coAuthorizedPost<T>(path: string, body: unknown, retryOnUnauthorized = true): Promise<T> {
    const config = getN1coConfig();
    const token = await getN1coAccessToken(!retryOnUnauthorized);

    const res = await fetch(`${config.baseUrl}${path}`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            Accept: 'application/json',
        },
        body: JSON.stringify(body),
        cache: 'no-store',
    });

    if (res.status === 401 && retryOnUnauthorized) {
        clearN1coTokenCache();
        return n1coAuthorizedPost<T>(path, body, false);
    }

    const data = await res.json().catch(() => null);
    if (!res.ok) {
        const { message, code } = extractApiErrorMessage(data, `Error al comunicarse con la pasarela de pagos (${res.status}).`);
        throw new N1coApiError(message, res.status, code);
    }

    return data as T;
}

/**
 * Tokeniza los datos de tarjeta en n1co (/api/v3/PaymentMethods) para obtener un cardId.
 * Nota de seguridad: nunca loguear ni persistir el PAN o CVV.
 */
export async function tokenizeN1coCard(params: {
    customer: N1coCustomer;
    card: N1coCardInput;
}): Promise<N1coPaymentMethodResponse> {
    const cleanNumber = params.card.number.replace(/\D/g, '');
    const cleanMonth = params.card.expirationMonth.replace(/\D/g, '').padStart(2, '0');
    const rawYear = params.card.expirationYear.replace(/\D/g, '');
    const cleanYear = rawYear.length === 2 ? `20${rawYear}` : rawYear;
    const cleanCvv = params.card.cvv.replace(/\D/g, '');

    const data = await n1coAuthorizedPost<N1coPaymentMethodResponse>('/PaymentMethods', {
        customer: params.customer,
        card: {
            number: cleanNumber,
            cardHolder: params.card.cardHolder.trim().toUpperCase(),
            expirationMonth: cleanMonth,
            expirationYear: cleanYear,
            cvv: cleanCvv,
            singleUse: params.card.singleUse ?? true,
        },
    });

    if (!data?.success || !data?.id) {
        throw new N1coApiError(
            data?.message || 'No se pudo validar la tarjeta. Verifica los datos e intenta de nuevo.',
            400,
            'TOKENIZATION_FAILED'
        );
    }

    return data;
}

/**
 * Ejecuta un cobro en n1co (/api/v3/Charges).
 * Puede retornar status 'SUCCEEDED', 'AUTHENTICATION_REQUIRED' (3DS) o 'FAILED'.
 */
export async function createN1coCharge(params: N1coChargeRequest): Promise<N1coChargeResponse> {
    const config = getN1coConfig();
    const payload: Record<string, unknown> = {
        customer: params.customer,
        order: {
            id: params.order.id,
            amount: Math.round(params.order.amount * 100) / 100,
            description: params.order.description.slice(0, 200),
            name: params.order.name.slice(0, 120),
        },
        cardId: params.cardId,
        authenticationId: params.authenticationId ?? null,
    };

    if (params.billingInfo) {
        payload.billingInfo = params.billingInfo;
    }

    const locationCode = params.locationCode ?? config.locationCode;
    if (locationCode) {
        payload.locationCode = locationCode;
    }

    if (params.metadata && params.metadata.length > 0) {
        payload.metadata = params.metadata;
    }

    return n1coAuthorizedPost<N1coChargeResponse>('/Charges', payload);
}

/**
 * Solicita el reembolso / cancelación de una orden en n1co (/api/v3/Refunds).
 */
export async function refundN1coOrder(params: {
    orderId: string;
    cancellationReason: string;
}): Promise<N1coRefundResponse> {
    return n1coAuthorizedPost<N1coRefundResponse>('/Refunds', {
        orderId: params.orderId,
        cancellationReason: params.cancellationReason,
    });
}
