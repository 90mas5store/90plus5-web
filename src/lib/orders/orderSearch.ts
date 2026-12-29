import { parseOrderCode } from './orderCode';

/** Quita los caracteres con significado especial en los filtros de PostgREST. */
export const sanitizeSearchTerm = (raw: string) => raw.replace(/[%_*(),."'\\:]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);

/**
 * Filtro `.or()` para buscar pedidos por cliente o por código.
 * `id` es uuid y no admite `ilike`: el código se busca exacto o por rango. Null si no hay nada que buscar.
 */
export function buildOrderSearchFilter(raw: string): string | null {
    // El correo lleva puntos y guiones bajos: se buscan como comodín de un carácter
    const emailTerm = raw.trim().slice(0, 60).replace(/[%*(),"'\\:\s]/g, '').replace(/\./g, '_');
    const term = sanitizeSearchTerm(raw);
    if (!term) return null;

    const filters = [`customer_name.ilike.%${term}%`, `customer_phone.ilike.%${term}%`];
    if (emailTerm) filters.push(`customer_email.ilike.%${emailTerm}%`);

    const code = parseOrderCode(raw);
    if (code?.kind === 'uuid') filters.push(`id.eq.${code.id}`);
    if (code?.kind === 'short') filters.push(`and(id.gte.${code.minId},id.lte.${code.maxId})`);
    return filters.join(',');
}
