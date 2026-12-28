import { z } from 'zod';

/**
 * Avisos automáticos por correo (Comunicaciones → Avisos automáticos).
 * Se guardan en store_settings → customer_alerts. Módulo puro: sirve en servidor y navegador.
 */
export const CUSTOMER_ALERTS_KEY = 'customer_alerts';

export const ALERT_KINDS = ['cart', 'closing', 'team'] as const;
export type AlertKind = (typeof ALERT_KINDS)[number];
/** Los que el cliente pide con su correo y confirma desde su bandeja. */
export type SubscriptionTopic = Exclude<AlertKind, 'cart'>;

/** Un carrito guardado se borra después de estos días. */
export const SAVED_CART_DAYS = 30;
export const MAX_SAVED_CART_ITEMS = 20;
/** Un modelo deja de ser "nuevo" para los avisos después de estos días. */
export const NEW_MODEL_DAYS = 14;
/** Modelos recientes que acompañan el aviso de cierre. */
export const CLOSING_PRODUCTS = 3;
/** Cuántos puede escoger el admin para ese aviso. */
export const MAX_CLOSING_PRODUCTS = 6;
/** Tope de avisos por día: el resto de la cuota del correo queda para los pedidos. */
export const DAILY_ALERT_LIMIT = 60;

const text = (label: string, max: number) =>
    z.string().trim().min(1, `Falta ${label}`).max(max, `${label}: máximo ${max} caracteres`);

const alertBase = {
    enabled: z.boolean(),
    subject: text('el asunto', 120),
    heading: text('el título', 120),
    body: text('el mensaje', 1500),
    cta: text('el texto del botón', 40),
    /** Foto grande de arriba; vacía, el correo va sin ella. */
    image: z.union([z.literal(''), z.string().url('La foto no es válida')]),
};

export const customerAlertsSchema = z.object({
    cart: z.object({
        ...alertBase,
        hours: z.number().int().min(2, 'Esperá al menos 2 horas').max(72, 'Esperá como máximo 72 horas'),
    }),
    closing: z.object({
        ...alertBase,
        daysBefore: z.number().int().min(1, 'Avisá al menos 1 día antes').max(5, 'Avisá como máximo 5 días antes'),
        /** Modelos que escogió el admin; vacío, salen los más nuevos. */
        productIds: z.array(z.string().uuid()).max(MAX_CLOSING_PRODUCTS).default([]),
    }),
    team: z.object(alertBase),
});

export type CustomerAlertsSettings = z.infer<typeof customerAlertsSchema>;

/** Apagados: nada se muestra ni se envía hasta que el admin los encienda. */
export const INITIAL_CUSTOMER_ALERTS: CustomerAlertsSettings = {
    cart: {
        enabled: false,
        hours: 6,
        subject: 'Tu pedido quedó calentando banca',
        heading: 'Dejaste la jugada a medias',
        body: '¡Qué ondas! Nos pediste que te avisáramos, y aquí estamos. Lo tuyo sigue guardado tal como lo dejaste; solo falta el último toque para meterla.\n\n**No te vamos a marcar al hombre:** este es el único recordatorio que te mandamos por este carrito.',
        cta: 'Terminar la jugada',
        image: '',
    },
    closing: {
        enabled: false,
        daysBefore: 2,
        productIds: [],
        subject: 'Ya casi pitan: pedidos hasta el {{cierre}}',
        heading: 'Estamos en tiempo de reposición',
        body: 'El árbitro ya está viendo el reloj, y vos nos pediste que te avisáramos.\n\nSi confirmás a más tardar el **{{cierre}}**, lo tuyo se viene en este viaje. Si entra después, le toca esperar el siguiente.\n\n¿Ya le tenés el ojo puesto a una? No la dejés para el último minuto.',
        cta: 'Escoger la mía',
        image: '',
    },
    team: {
        enabled: false,
        subject: '¡Ya cayó lo nuevo de {{equipo}}!',
        heading: 'Llegaron refuerzos para tu clóset',
        body: 'Nos pediste que te pasáramos el dato, y aquí va de primera: ya está en la tienda lo nuevo de **{{equipo}}**.\n\nMiralo con calma, y si te cuadra, escogé tu talla y pedilo.',
        cta: 'Ver lo nuevo',
        image: '',
    },
};

/** Qué puede escribir el admin en cada aviso. */
export const ALERT_VARIABLES: Record<AlertKind, string[]> = {
    cart: [],
    closing: ['{{cierre}}'],
    team: ['{{equipo}}'],
};

export function fillAlertVariables(value: string, variables: Record<string, string>): string {
    return value.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, name: string) => variables[name.toLowerCase()] ?? match);
}

/** Qué avisos se ofrecen en la tienda. */
export type AvailableAlerts = Record<AlertKind, boolean>;
export const NO_ALERTS: AvailableAlerts = { cart: false, closing: false, team: false };

/** Lo que falta para poder encenderlos, en palabras del admin. */
export interface AlertsReadiness {
    tables: boolean;
    schedule: boolean;
    email: boolean;
}

export const isReady = ({ tables, schedule, email }: AlertsReadiness) => tables && schedule && email;

/** Un modelo tal como sale en los correos. */
export interface AlertModel {
    id: string;
    name: string;
    slug: string;
    image_url: string | null;
    teams: { name: string } | null;
}

/** Datos reales de la tienda para la vista previa del admin. */
export interface AlertSamples {
    products: Array<AlertModel & { price: number }>;
    closing: string;
    closingAutomatic: AlertModel[];
    closingChosen: AlertModel[];
}
