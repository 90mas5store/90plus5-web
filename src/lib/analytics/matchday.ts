import { sendAnalyticsEvent } from '@/components/analytics/AnalyticsTracker';

/** Dónde se le muestra el partido al cliente. */
export type MatchdaySpot = 'portada' | 'ficha';

/** Vio el partido, o tocó algo de él (ir a las camisas, usar el cupón). */
export function trackMatchday(action: 'view' | 'click', spot: MatchdaySpot, details: Record<string, unknown> = {}) {
    // Directo, sin window.trackEvent: el partido puede aparecer antes de que cargue el medidor
    sendAnalyticsEvent(`matchday_${action}`, { spot, ...details });
}
