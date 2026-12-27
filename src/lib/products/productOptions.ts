import type { SupabaseClient } from '@supabase/supabase-js';
import { getPlayersByProduct, getPlayersByTeam, getProductOptionsFromSupabase } from '@/lib/api';
import type { CustomizerProduct, ProductOptionsState } from '@/types/productCustomizer';

type ProductRef = Pick<CustomizerProduct, 'id' | 'team_id' | 'product_variants'>;

/** Dorsales de la camisa; si no tiene plantilla propia, los del equipo. */
async function loadDorsales(client: SupabaseClient, product: ProductRef): Promise<ProductOptionsState['dorsales']> {
    try {
        const own = await getPlayersByProduct(product.id, client);
        const players =
            own.length > 0 || !product.team_id ? own : await getPlayersByTeam(product.team_id, client);
        return players.map((p: { id: string; name: string; number: number | null }) => ({
            id: p.id,
            jugador: p.name,
            numero: p.number?.toString() || '',
        }));
    } catch {
        // Sin plantilla se puede comprar igual y personalizar con nombre propio
        return [];
    }
}

/** Versiones, tallas, parches, dorsales y precios de la ficha, leídos en el servidor para que salgan en el HTML. */
export async function loadProductOptions(client: SupabaseClient, product: ProductRef): Promise<ProductOptionsState> {
    const [options, dorsales] = await Promise.all([
        getProductOptionsFromSupabase(product.id, client),
        loadDorsales(client, product),
    ]);

    const preciosPorVersion: ProductOptionsState['preciosPorVersion'] = {};
    const originalesPorVersion: ProductOptionsState['originalesPorVersion'] = {};
    product.product_variants?.forEach((v) => {
        if (!v.active) return;
        preciosPorVersion[v.version] = v.price;
        originalesPorVersion[v.version] = { price: v.original_price || 0, active: !!v.active_original_price };
    });

    return { ...options, dorsales, preciosPorVersion, originalesPorVersion };
}
