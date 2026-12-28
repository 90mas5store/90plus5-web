import { SAVED_CART_DAYS } from '@/lib/config/customerAlerts';
import { INFO_ROUTES } from '@/lib/config/routes';
import { sealToken } from '@/lib/security/sealedToken';

/** Enlace que abre un carrito guardado; dura lo mismo que el carrito. */
export const restoreCartPath = (id: string) =>
    `${INFO_ROUTES.restoreCart}?t=${sealToken('cart-restore', { id }, SAVED_CART_DAYS * 24 * 60 * 60)}`;
