import type { z } from 'zod';
import { BUSINESS_LOGIC } from '@/lib/constants';
import { createOrderSchema } from '@/lib/validations';

export type ValidatedOrderPayload = z.output<typeof createOrderSchema>;

export type ParseOrderPayloadResult =
    | { success: true; data: ValidatedOrderPayload }
    | { success: false; details: string };

/**
 * Valida el pedido enviado por el checkout. Es la única puerta de entrada para las rutas que
 * crean pedidos (transferencia, n1co y PixelPay): cantidades enteras de 1 a 99, UUIDs y contacto.
 */
export function parseOrderPayload(raw: unknown): ParseOrderPayloadResult {
    let input = raw;

    // Normalizar número de teléfono si viene como 8 dígitos sin prefijo
    if (raw && typeof raw === 'object' && 'customer_phone' in raw && typeof raw.customer_phone === 'string') {
        const stripped = raw.customer_phone.replace(/[\s\-()]/g, '');
        if (/^[0-9]{8}$/.test(stripped)) {
            input = { ...raw, customer_phone: `${BUSINESS_LOGIC.CONTACT.PHONE_PREFIX}${stripped}` };
        }
    }

    const result = createOrderSchema.safeParse(input);
    if (!result.success) {
        return { success: false, details: result.error.issues.map((issue) => issue.message).join(' | ') };
    }
    return { success: true, data: result.data };
}
