import { cookies } from 'next/headers';
import { openToken } from '@/lib/security/sealedToken';

/** Mis pedidos: el correo abre una sesión corta que solo sirve para ver los pedidos propios. */
export const ORDERS_COOKIE = 'mis_pedidos';
export const ORDERS_LINK_MINUTES = 30;
export const ORDERS_SESSION_DAYS = 7;

/** Correo que ya demostró ser suyo, o null. */
export async function getOrdersSessionEmail(): Promise<string | null> {
    const token = (await cookies()).get(ORDERS_COOKIE)?.value;
    return token ? openToken('orders-session', token)?.email ?? null : null;
}
