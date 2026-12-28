import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type { CartItem } from '@/context/CartContext';
import { MAX_SAVED_CART_ITEMS } from '@/lib/config/customerAlerts';
import { OrderItemsError, priceOrderItems } from '@/lib/orders/priceOrderItems';
import { isShoeProduct } from '@/lib/utils/shoeSizes';
import { sanitizeText } from '@/lib/validations';

/** Lo mínimo para rearmar el carrito: nombre, foto y precio se leen del catálogo al volver. */
const savedCartItemSchema = z.object({
    product_id: z.string().uuid(),
    variant_id: z.string().uuid(),
    size_id: z.string().uuid().nullable(),
    patch_id: z.string().uuid().nullable(),
    player_id: z.string().uuid().nullable(),
    quantity: z.number().int().min(1).max(99),
    number: z.string().trim().max(3).regex(/^\d*$/),
    name: z.string().max(30).transform(sanitizeText),
});

export const savedCartItemsSchema = z.array(savedCartItemSchema).min(1).max(MAX_SAVED_CART_ITEMS);
export type SavedCartItem = z.infer<typeof savedCartItemSchema>;

type Named = { name: string } | null;
interface ProductRow {
    id: string;
    name: string;
    image_url: string | null;
    color_name: string | null;
    teams: Named;
    brands: Named;
    categories: { name: string; slug: string | null } | null;
}

/** Arma los artículos con el precio de hoy. Lo que ya no se vende no vuelve. */
export async function restoreCartItems(db: SupabaseClient, saved: SavedCartItem[]): Promise<CartItem[]> {
    const priced = (
        await Promise.all(
            saved.map(async (item) => {
                try {
                    return (await priceOrderItems(db, [item])).items[0];
                } catch (error) {
                    if (error instanceof OrderItemsError) return null;
                    throw error;
                }
            })
        )
    ).filter((item): item is NonNullable<typeof item> => item !== null);
    if (priced.length === 0) return [];

    const ids = (values: Array<string | null>) => [...new Set(values.filter((value): value is string => Boolean(value)))];
    const [products, variants, sizes, patches] = await Promise.all([
        db
            .from('products')
            .select('id, name, image_url, color_name, teams (name), brands (name), categories (name, slug)')
            .in('id', ids(priced.map((item) => item.product_id))),
        db.from('product_variants').select('id, version').in('id', ids(priced.map((item) => item.variant_id))),
        db.from('sizes').select('id, label').in('id', ids(priced.map((item) => item.size_id))),
        db.from('patches').select('id, name').in('id', ids(priced.map((item) => item.patch_id))).eq('active', true),
    ]);
    const failed = [products, variants, sizes, patches].find(({ error }) => error);
    if (failed?.error) throw new Error(`No se pudo leer el carrito guardado: ${failed.error.message}`);

    const productById = new Map((products.data as unknown as ProductRow[]).map((row) => [row.id, row]));
    const versionById = new Map((variants.data ?? []).map((row) => [row.id, row.version as string]));
    const sizeById = new Map((sizes.data ?? []).map((row) => [row.id, row.label as string]));
    const patchById = new Map((patches.data ?? []).map((row) => [row.id, row.name as string]));

    return priced.flatMap((item) => {
        const product = productById.get(item.product_id);
        if (!product) return [];
        const talla = item.size_id ? sizeById.get(item.size_id) ?? '' : '';
        const parche = item.patch_id ? patchById.get(item.patch_id) ?? null : null;
        const isShoe = isShoeProduct({
            categoryName: product.categories?.name,
            categorySlug: product.categories?.slug,
            productName: product.name,
            availableSizes: talla ? [talla] : [],
        });
        return [{
            id: product.id,
            modelo: product.name,
            equipo: product.teams?.name || product.brands?.name || '',
            liga: product.categories?.name || '',
            tipo: isShoe ? 'calzado' : undefined,
            color: product.color_name || undefined,
            version: versionById.get(item.variant_id),
            talla,
            parche,
            variant_id: item.variant_id,
            size_id: item.size_id,
            patch_id: parche ? item.patch_id : null,
            player_id: item.player_id,
            dorsalNumero: item.number,
            dorsalNombre: item.name,
            imagen: product.image_url || '',
            precio: item.unit_price,
            cantidad: item.quantity,
        }];
    });
}
