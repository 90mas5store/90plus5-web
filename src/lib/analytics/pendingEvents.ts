import { getConsentLevel } from '@/lib/privacy/consent';

/** Tope de eventos en espera: basta para una visita que tarda en responder el aviso. */
const MAX_PENDING = 30;

/**
 * Los eventos esperan en memoria mientras el cliente no responde el aviso.
 * Si acepta se envían; si rechaza o cierra la página, se pierden sin salir del navegador.
 */
let pending: (() => void)[] = [];

export function whenMeasurementAllowed(send: () => void) {
    const consent = getConsentLevel();
    if (consent === 'all') send();
    else if (consent === null && pending.length < MAX_PENDING) pending.push(send);
}

/** Se llama cuando cambia la decisión del cliente. */
export function settlePendingEvents() {
    const consent = getConsentLevel();
    if (consent === null) return;
    const events = pending;
    pending = [];
    if (consent === 'all') events.forEach((send) => send());
}
