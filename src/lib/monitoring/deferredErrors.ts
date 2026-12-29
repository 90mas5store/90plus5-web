/**
 * El registro de errores pesa más que cualquier página: se descarga cuando la tienda ya se ve.
 * Los errores que ocurran antes se guardan y se mandan al estar listo.
 */
const load = () => import('./sentryBrowser');

/** Espera máxima si el teléfono nunca queda libre. */
const IDLE_TIMEOUT_MS = 6000;
/** Safari no tiene requestIdleCallback. */
const FALLBACK_DELAY_MS = 3000;

function whenIdle(run: () => void) {
    const wait = () =>
        'requestIdleCallback' in window
            ? window.requestIdleCallback(run, { timeout: IDLE_TIMEOUT_MS })
            : setTimeout(run, FALLBACK_DELAY_MS);
    if (document.readyState === 'complete') wait();
    else window.addEventListener('load', wait, { once: true });
}

export function startDeferredErrorReporting() {
    const early: unknown[] = [];
    const keepError = (event: ErrorEvent) => early.push(event.error ?? event.message);
    const keepRejection = (event: PromiseRejectionEvent) => early.push(event.reason);
    window.addEventListener('error', keepError);
    window.addEventListener('unhandledrejection', keepRejection);

    whenIdle(() => {
        load()
            .then(({ startSentry, reportError }) => {
                window.removeEventListener('error', keepError);
                window.removeEventListener('unhandledrejection', keepRejection);
                startSentry();
                early.forEach((error) => reportError(error));
            })
            .catch(() => undefined);
    });
}

/** Para un error que ya se atrapó. */
export function reportCaughtError(error: unknown) {
    load().then(({ reportError }) => reportError(error)).catch(() => undefined);
}
