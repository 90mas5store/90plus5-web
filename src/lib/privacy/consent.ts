/**
 * Permiso de medición del cliente. Hasta que acepta solo se suma su visita a un total anónimo (VisitCounter).
 * Módulo sin React: también lo usa la configuración de Sentry.
 */
export const CONSENT_STORAGE_KEY = '90plus5_cookie_consent';
export const CONSENT_CHANGED_EVENT = 'cookie_consent_changed';
export const CONSENT_REOPEN_EVENT = 'cookie_consent_reopen';
export const ANALYTICS_SESSION_KEY = '90plus5_analytics_session';

export type ConsentLevel = 'all' | 'essential' | null;

/** Cookies que dejan las herramientas de medición (Google Analytics, Meta y Clarity). */
const MEASUREMENT_COOKIES = /^(_ga|_gid|_gat|_fbp|_fbc|_clck|_clsk)/;

export function getConsentLevel(): ConsentLevel {
    if (typeof window === 'undefined') return null;
    try {
        const saved = window.localStorage.getItem(CONSENT_STORAGE_KEY);
        return saved === 'all' || saved === 'essential' ? saved : null;
    } catch {
        return null;
    }
}

function clearMeasurementData() {
    const parts = window.location.hostname.split('.');
    const domains = ['', ...parts.map((_, i) => `; domain=.${parts.slice(i).join('.')}`)];
    document.cookie
        .split(';')
        .map((cookie) => cookie.split('=')[0].trim())
        .filter((name) => MEASUREMENT_COOKIES.test(name))
        .forEach((name) => domains.forEach((domain) => {
            document.cookie = `${name}=; path=/; max-age=0${domain}`;
        }));
    try {
        window.sessionStorage.removeItem(ANALYTICS_SESSION_KEY);
    } catch {
        /* almacenamiento bloqueado: no había nada que borrar */
    }
}

export function setConsentLevel(level: 'all' | 'essential') {
    const withdrawn = getConsentLevel() === 'all' && level === 'essential';
    try {
        window.localStorage.setItem(CONSENT_STORAGE_KEY, level);
    } catch {
        /* almacenamiento bloqueado: sin permiso guardado no se mide */
    }
    window.dispatchEvent(new Event(CONSENT_CHANGED_EVENT));
    if (withdrawn) {
        // Los programas ya cargados solo se detienen al recargar
        clearMeasurementData();
        window.location.reload();
    }
}

/** Vuelve a mostrar el aviso para cambiar la decisión. */
export const reopenConsent = () => window.dispatchEvent(new Event(CONSENT_REOPEN_EVENT));
