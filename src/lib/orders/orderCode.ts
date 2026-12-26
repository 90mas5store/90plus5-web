const FULL_UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Código corto: exactamente los 8 caracteres que mostramos al cliente.
 * Aceptar menos permitiría encontrar pedidos ajenos adivinando prefijos.
 */
const SHORT_CODE_REGEX = /^[0-9a-f]{8}$/i;

export type OrderCode =
    | { kind: 'uuid'; id: string }
    | { kind: 'short'; minId: string; maxId: string };

/** Interpreta el identificador público de un pedido (UUID completo o código de 8 caracteres). */
export function parseOrderCode(raw: string): OrderCode | null {
    const code = raw.trim().replace(/^#/, '').toLowerCase();
    if (FULL_UUID_REGEX.test(code)) return { kind: 'uuid', id: code };
    if (!SHORT_CODE_REGEX.test(code)) return null;
    return {
        kind: 'short',
        minId: `${code}-0000-0000-0000-000000000000`,
        maxId: `${code}-ffff-ffff-ffff-ffffffffffff`,
    };
}
