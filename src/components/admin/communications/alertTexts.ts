import type { AlertKind, AlertSamples, AlertsReadiness, CustomerAlertsSettings } from '@/lib/config/customerAlerts';

export interface AlertStats {
    asked: number;
    sent: number;
}

export interface AlertsData {
    settings: CustomerAlertsSettings;
    readiness: AlertsReadiness;
    samples: AlertSamples;
    stats: Record<AlertKind, AlertStats> | null;
}

/** Cómo se le explica cada aviso a quien administra. */
export const ALERT_TEXTS: Record<AlertKind, { title: string; where: string; asked: string }> = {
    cart: {
        title: 'Carrito pendiente',
        where: 'Lo piden en el carrito o al empezar el pago. Uno por mes a cada cliente, y ninguno si ya compró.',
        asked: 'carritos en espera',
    },
    closing: {
        title: 'Próximo cierre de pedidos',
        where: 'Lo piden al final del catálogo. Usa los días de cierre de Cuentas.',
        asked: 'suscritos',
    },
    team: {
        title: 'Modelos nuevos por equipo',
        where: 'Lo piden en la página de cada equipo. Junta en un correo lo que subiste desde el último aviso.',
        asked: 'suscripciones',
    },
};
