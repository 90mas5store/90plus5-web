import { revalidatePath } from 'next/cache';

/** Refresca la tienda: el pie de todas las páginas anuncia los bancos y formas de pago. */
export function revalidatePaymentPages() {
    revalidatePath('/', 'layout');
}
