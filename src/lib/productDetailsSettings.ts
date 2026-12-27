import { createAdminClient } from '@/lib/supabase/admin';
import {
    INITIAL_PRODUCT_DETAILS,
    PRODUCT_DETAILS_KEY,
    productDetailsSchema,
    type ProductDetailsSettings,
} from '@/lib/config/productDetails';

/** Textos de la ficha guardados en el admin. Lanza un error si no se pueden leer. */
export async function requireProductDetails(): Promise<ProductDetailsSettings> {
    const { data, error } = await createAdminClient()
        .from('store_settings')
        .select('value')
        .eq('key', PRODUCT_DETAILS_KEY)
        .maybeSingle();
    if (error) throw new Error(`No se pudieron leer los textos de la ficha: ${error.message}`);
    return data?.value ? productDetailsSchema.parse(data.value) : INITIAL_PRODUCT_DETAILS;
}

/** Igual, para mostrar en la tienda: si la base falla usa los textos iniciales. */
export async function getProductDetailsSettings(): Promise<ProductDetailsSettings> {
    try {
        return await requireProductDetails();
    } catch (error) {
        console.error('[productDetails]', error);
        return INITIAL_PRODUCT_DETAILS;
    }
}
