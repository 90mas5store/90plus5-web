import { z } from 'zod';
import { daysUntilCutoff, formatCutoff, getNextCutoff } from './orderCycle';
import { fillPolicyVariables, type OrderPolicy } from './orderPolicy';

/**
 * Marquesina de la portada: qué avisos salen y cómo se leen.
 * Módulo puro (servidor y navegador). El valor vigente lo lee `getMarqueeSettings()`.
 */

export const SECONDS_PER_NOTICE = { min: 3, max: 15 } as const;
export const COUNTDOWN_DAYS = { min: 0, max: 10 } as const;

export const marqueeItemSchema = z.object({
    id: z.string().min(1),
    highlight: z.string().trim().max(50, 'El destacado no puede pasar de 50 caracteres').default(''),
    text: z.string().trim().min(1, 'Todos los avisos necesitan un texto').max(250, 'El texto no puede pasar de 250 caracteres'),
    href: z.string().trim().max(300).regex(/^(\/(?!\/)\S*)?$/, 'El enlace debe ser una página de la tienda y empezar con /').default(''),
    active: z.boolean().default(true),
});

export const marqueeSettingsSchema = z.object({
    enabled: z.boolean().default(true),
    /** Cuánto dura cada aviso en pantalla. */
    secondsPerNotice: z.number().int().min(SECONDS_PER_NOTICE.min).max(SECONDS_PER_NOTICE.max).default(5),
    /** Desde cuántos días antes del cierre se cuenta regresivamente. 0 la apaga. */
    countdownDays: z.number().int().min(COUNTDOWN_DAYS.min).max(COUNTDOWN_DAYS.max).default(5),
    items: z.array(marqueeItemSchema).min(1, 'Debe haber al menos un aviso').max(12, 'Máximo 12 avisos'),
});

export type MarqueeItem = z.infer<typeof marqueeItemSchema>;
export type MarqueeBarSettings = z.infer<typeof marqueeSettingsSchema>;

export const DEFAULT_MARQUEE_SETTINGS: MarqueeBarSettings = {
    enabled: true,
    secondsPerNotice: 5,
    countdownDays: 5,
    items: [
        { id: 'cutoff', highlight: 'Próximo cierre', text: '{proximo_cierre} · Llega a Honduras en {plazo}', href: '/catalogo', active: true },
        { id: 'deposit', highlight: 'Encargala con el {anticipo}', text: 'el resto lo pagás antes de la entrega o al recibir', href: '/ayuda#pagos', active: true },
        { id: 'shipping', highlight: 'Envíos', text: 'a los 18 departamentos de Honduras', href: '/ayuda#envios', active: true },
    ],
};

/** Un aviso listo para mostrar. */
export type Notice = Pick<MarqueeItem, 'id' | 'highlight' | 'text' | 'href'>;

const CUTOFF_VARIABLE = /\{(proximo_cierre|auto_cutoff)\}/gi;
const mentionsCutoff = ({ text }: MarqueeItem) => text.search(CUTOFF_VARIABLE) >= 0;

function countdown(days: number, date: string): Pick<Notice, 'highlight' | 'text'> {
    if (days === 0) return { highlight: 'Último día para pedir', text: 'cerramos hoy' };
    return { highlight: days === 1 ? 'Queda 1 día para pedir' : `Quedan ${days} días para pedir`, text: `cerramos el ${date}` };
}

/** Avisos activos con sus variables resueltas. Cerca del cierre, el que lleva la fecha pasa a cuenta regresiva. */
export function buildNotices({ items, countdownDays }: MarqueeBarSettings, policy: OrderPolicy, now: Date): Notice[] {
    const date = formatCutoff(getNextCutoff(policy, now));
    const days = daysUntilCutoff(policy, now);
    const fill = (text: string) => fillPolicyVariables(text, policy).replace(CUTOFF_VARIABLE, date);
    const active = items.filter((item) => item.active);
    const counting = countdownDays > 0 && days <= countdownDays ? active.find(mentionsCutoff) : undefined;

    return active.map((item) => ({
        id: item.id,
        href: item.href,
        highlight: fill(item.highlight),
        text: fill(item.text),
        ...(item === counting && countdown(days, date)),
    }));
}
