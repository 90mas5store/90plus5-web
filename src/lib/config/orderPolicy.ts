import { z } from 'zod';
import { SITE_CONFIG } from './site';

/**
 * Reglas del pedido que decide el admin (Cuentas & Pagos → Pedidos y envíos).
 * Se guardan en store_settings → order_policy.
 *
 * Este módulo es puro (sirve en servidor y navegador). Para leer el valor vigente:
 *  - Servidor: getOrderPolicy() / requireOrderPolicy() de `@/lib/orderPolicySettings`
 *  - Cliente: useOrderPolicy() de `@/context/OrderPolicyContext`
 */

export const ORDER_POLICY_KEY = 'order_policy';

/** Hasta el 28: existe en todos los meses. */
export const MAX_CUTOFF_DAY = 28;

const freeShippingZoneSchema = z.object({
    department: z.string().trim().min(1).max(80),
    municipality: z.string().trim().min(1).max(80),
});

export const orderPolicySchema = z.object({
    depositPercent: z.number().int('El anticipo debe ser un número entero').min(1, 'El anticipo mínimo es 1%').max(99, 'El anticipo máximo es 99%'),
    leadTimeWeeks: z
        .object({
            min: z.number().int().min(1, 'El plazo mínimo es 1 semana').max(26),
            max: z.number().int().min(1).max(26, 'El plazo máximo es 26 semanas'),
        })
        .refine(({ min, max }) => min <= max, 'El plazo mínimo no puede ser mayor que el máximo'),
    cutoffDays: z
        .array(z.number().int().min(1).max(MAX_CUTOFF_DAY, `Los días de cierre van del 1 al ${MAX_CUTOFF_DAY}`))
        .min(1, 'Agrega al menos un día de cierre')
        .max(10)
        .transform((days) => Array.from(new Set(days)).sort((a, b) => a - b)),
    shippingCost: z.number().min(0, 'El envío no puede ser negativo').max(10_000),
    freeShippingZones: z.array(freeShippingZoneSchema).max(300),
});

export type OrderPolicy = z.infer<typeof orderPolicySchema>;
export type FreeShippingZone = OrderPolicy['freeShippingZones'][number];

/** Punto de partida mientras el admin no haya guardado los suyos. */
export const INITIAL_ORDER_POLICY: OrderPolicy = {
    depositPercent: 50,
    leadTimeWeeks: { min: 3, max: 5 },
    cutoffDays: [5, 15, 25],
    shippingCost: 140,
    freeShippingZones: [
        { department: 'Francisco Morazán', municipality: 'Tegucigalpa' },
        { department: 'Francisco Morazán', municipality: 'Distrito Central' },
    ],
};

const formatList = (items: string[]) => new Intl.ListFormat('es', { type: 'conjunction' }).format(items);

/** "3 a 5 semanas" */
export function formatLeadTime({ leadTimeWeeks: { min, max } }: OrderPolicy): string {
    if (min === max) return `${min} ${min === 1 ? 'semana' : 'semanas'}`;
    return `${min} a ${max} semanas`;
}

/** Porcentaje que queda por pagar después del anticipo. */
export const balancePercent = ({ depositPercent }: OrderPolicy) => 100 - depositPercent;

/** Anticipo de un total, redondeado a centavos. */
export function calcDeposit(total: number, { depositPercent }: OrderPolicy): number {
    return Math.round(total * depositPercent) / 100;
}

/**
 * Anticipo de un pedido ya creado cuyo total cambió: conserva el porcentaje que
 * se le prometió al cliente, aunque el admin haya cambiado la regla después.
 */
export function recalcDeposit(
    newTotal: number,
    previous: { total: number; deposit: number },
    policy: OrderPolicy
): number {
    const ratio = previous.total > 0 ? previous.deposit / previous.total : 0;
    if (ratio <= 0 || ratio >= 1) return calcDeposit(newTotal, policy);
    return Math.round(newTotal * ratio * 100) / 100;
}

export function isFreeShipping(department: string, municipality: string, policy: OrderPolicy): boolean {
    return policy.freeShippingZones.some(
        (zone) => zone.department === department && zone.municipality === municipality
    );
}

export function calcShippingCost(department: string, municipality: string, policy: OrderPolicy): number {
    return isFreeShipping(department, municipality, policy) ? 0 : policy.shippingCost;
}

/** "Tegucigalpa y Distrito Central", o null si ninguna zona tiene envío gratis. */
export function formatFreeZones({ freeShippingZones }: OrderPolicy): string | null {
    return freeShippingZones.length > 0 ? formatList(freeShippingZones.map((zone) => zone.municipality)) : null;
}

/** Qué hace la tienda, para quién y qué consigue el cliente. Única fuente de esta frase. */
export function buildValueProposition(policy: OrderPolicy): string {
    return `Camisetas de fútbol por encargo para todo ${SITE_CONFIG.country}: elige equipo, versión, talla y dorsal, y recíbela en ${formatLeadTime(policy)}.`;
}

/** Variables que el admin puede usar en sus textos, para no reescribirlos al cambiar una regla. */
export const POLICY_VARIABLES = {
    anticipo: (policy: OrderPolicy) => `${policy.depositPercent}%`,
    saldo: (policy: OrderPolicy) => `${balancePercent(policy)}%`,
    plazo: formatLeadTime,
    dias_cierre: (policy: OrderPolicy) => formatList(policy.cutoffDays.map(String)),
} as const;

/** Reemplaza {anticipo}, {saldo}, {plazo} y {dias_cierre} por su valor vigente. */
export function fillPolicyVariables(text: string, policy: OrderPolicy): string {
    return text.replace(/\{(anticipo|saldo|plazo|dias_cierre)\}/gi, (_, name: string) =>
        POLICY_VARIABLES[name.toLowerCase() as keyof typeof POLICY_VARIABLES](policy)
    );
}
