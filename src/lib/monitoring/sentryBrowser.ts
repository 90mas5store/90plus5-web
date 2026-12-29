import * as Sentry from '@sentry/nextjs';
import { getConsentLevel } from '@/lib/privacy/consent';

/** Con permiso del cliente se guarda cómo se llegó al error; sin permiso, solo el error. */
function hasReplayConsent(): boolean {
    try {
        return getConsentLevel() === 'all';
    } catch {
        return false;
    }
}

export function startSentry() {
    const withReplay = hasReplayConsent();
    Sentry.init({
        dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
        tracesSampleRate: 0.05,
        replaysOnErrorSampleRate: withReplay ? 1.0 : 0,
        replaysSessionSampleRate: withReplay ? 0.05 : 0,
        integrations: withReplay ? [Sentry.replayIntegration({ maskAllText: true, blockAllMedia: false })] : [],
    });
}

export const reportError = (error: unknown) => Sentry.captureException(error);
