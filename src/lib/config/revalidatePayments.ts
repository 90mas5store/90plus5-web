import { revalidatePath } from 'next/cache';

/** Refresca todas las páginas que anuncian bancos o formas de pago. */
export function revalidatePaymentPages() {
    revalidatePath('/');
    revalidatePath('/checkout');
    revalidatePath('/pagar', 'layout');
    revalidatePath('/coleccion/[slug]', 'page');
    revalidatePath('/legal/terminos');
}
