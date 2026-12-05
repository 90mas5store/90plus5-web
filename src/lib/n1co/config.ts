/**
 * n1co EPay v3 Configuration
 *
 * Environments from official n1co Integration API v3 OpenAPI specification:
 * - Sandbox:    https://api-sandbox.n1co.shop/api/v3
 * - Production: https://api.n1co.com/api/v3
 *
 * Required server env vars:
 * - N1CO_CLIENT_ID
 * - N1CO_CLIENT_SECRET
 * - N1CO_ENV ('sandbox' | 'production')
 * - N1CO_LOCATION_CODE (optional)
 */

export type N1coEnv = 'sandbox' | 'production';

export interface N1coConfig {
    clientId: string;
    clientSecret: string;
    env: N1coEnv;
    baseUrl: string;
    locationCode: string | null;
}

export function normalizeN1coEnv(raw?: string | null): N1coEnv {
    const val = (raw || 'sandbox').trim().toLowerCase();
    return val === 'production' || val === 'live' ? 'production' : 'sandbox';
}

export function getN1coBaseUrl(env: N1coEnv): string {
    return env === 'production'
        ? 'https://api.n1co.com/api/v3'
        : 'https://api-sandbox.n1co.shop/api/v3';
}

export function getN1coConfig(): N1coConfig {
    const env = normalizeN1coEnv(process.env.N1CO_ENV);
    return {
        clientId: (process.env.N1CO_CLIENT_ID || '').trim(),
        clientSecret: (process.env.N1CO_CLIENT_SECRET || '').trim(),
        env,
        baseUrl: getN1coBaseUrl(env),
        locationCode: (process.env.N1CO_LOCATION_CODE || '').trim() || null,
    };
}

export function isN1coConfigured(): boolean {
    const cfg = getN1coConfig();
    return Boolean(cfg.clientId && cfg.clientSecret);
}

/**
 * ISO 3166-2:HN department codes for n1co billingInfo.stateCode
 */
const HONDURAS_DEPARTMENT_CODES: Record<string, string> = {
    atlantida: 'AT',
    choluteca: 'CH',
    colon: 'CL',
    comayagua: 'CM',
    copan: 'CP',
    cortes: 'CR',
    'el paraiso': 'EP',
    'francisco morazan': 'FM',
    'gracias a dios': 'GD',
    intibuca: 'IN',
    'islas de la bahia': 'IB',
    'la paz': 'LP',
    lempira: 'LE',
    ocotepeque: 'OC',
    olancho: 'OL',
    'santa barbara': 'SB',
    valle: 'VA',
    yoro: 'YO',
};

export function mapHondurasDepartmentCode(department?: string | null): string {
    if (!department) return 'FM';
    const normalized = department
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .toLowerCase();
    return HONDURAS_DEPARTMENT_CODES[normalized] || 'FM';
}

/**
 * Normalizes a Honduras phone number to E.164 format (+504XXXXXXXX)
 */
export function normalizeHondurasPhone(phone?: string | null): string {
    const digits = (phone || '').replace(/\D/g, '');
    if (!digits) return '+50400000000';
    if (digits.startsWith('504') && digits.length >= 11) {
        return `+${digits.slice(0, 11)}`;
    }
    if (digits.length === 8) {
        return `+504${digits}`;
    }
    return `+${digits}`;
}
