import { unstable_cache } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/admin';
import { SITE_CONFIG } from '@/lib/config/site';

async function fetchEdgePrice(ascending: boolean): Promise<number | null> {
    const { data, error } = await createAdminClient()
        .from('product_variants')
        .select('price, products!inner(active)')
        .eq('active', true)
        .eq('products.active', true)
        .gt('price', 0)
        .order('price', { ascending })
        .limit(1)
        .maybeSingle();
    if (error) throw error;
    return data ? Number(data.price) : null;
}

const getCachedRange = unstable_cache(
    async () => {
        const [min, max] = await Promise.all([fetchEdgePrice(true), fetchEdgePrice(false)]);
        return min !== null && max !== null ? { min, max } : null;
    },
    ['catalog-price-range'],
    { revalidate: 3600 }
);

/** Rango real de precios del catálogo activo ("HNL 899 - HNL 3499"), o null si no se pudo leer. */
export async function getCatalogPriceRange(): Promise<string | null> {
    try {
        const range = await getCachedRange();
        return range && `${SITE_CONFIG.currency} ${range.min} - ${SITE_CONFIG.currency} ${range.max}`;
    } catch (error) {
        console.error('[catalogPriceRange] No se pudo leer el rango de precios:', error);
        return null;
    }
}
