import type { SupabaseClient } from '@supabase/supabase-js';
import type { ValidatedOrderPayload } from './parseOrderPayload';

type OrderItemInput = ValidatedOrderPayload['items'][number];

export interface OrderProductScope {
    id: string;
    category_id: string;
    team_id: string;
}

type PriceableItem = Pick<OrderItemInput, 'product_id' | 'variant_id' | 'size_id' | 'quantity'>;

export interface PricedOrderItems<T> {
    items: Array<T & { variant_id: string; unit_price: number }>;
    products: OrderProductScope[];
    subtotal: number;
}

/** El carrito no se puede vender tal como llegó; el mensaje es apto para mostrarse al cliente. */
export class OrderItemsError extends Error {
    readonly status = 400;

    constructor(message: string) {
        super(message);
        this.name = 'OrderItemsError';
    }
}

const UNAVAILABLE_MESSAGE =
    'Uno de los artículos de tu carrito ya no está disponible. Quitalo y volvé a agregarlo desde el catálogo.';

const uniqueIds = (ids: Array<string | null | undefined>): string[] => [
    ...new Set(ids.filter((id): id is string => Boolean(id))),
];

/**
 * Calcula precios y subtotal desde la base de datos (nunca desde el cliente).
 * Exige que producto y variante estén activos y que la variante pertenezca al producto,
 * para que no se pueda pedir un artículo caro con el precio de otro.
 */
export async function priceOrderItems<T extends PriceableItem>(
    supabase: SupabaseClient,
    items: T[]
): Promise<PricedOrderItems<T>> {
    const productIds = uniqueIds(items.map((i) => i.product_id));
    const variantIds = uniqueIds(items.map((i) => i.variant_id));
    const sizeIds = uniqueIds(items.map((i) => i.size_id));

    if (items.some((i) => !i.variant_id)) {
        throw new OrderItemsError('Uno de los artículos no tiene versión seleccionada. Volvé a agregarlo desde el catálogo.');
    }

    const [productsRes, variantsRes, sizesRes] = await Promise.all([
        supabase.from('products').select('id, category_id, team_id, active, deleted_at').in('id', productIds),
        supabase.from('product_variants').select('id, price, product_id, active').in('id', variantIds),
        sizeIds.length > 0
            ? supabase.from('sizes').select('id, additional_cost').in('id', sizeIds)
            : Promise.resolve({ data: [], error: null }),
    ]);

    const dbError = productsRes.error || variantsRes.error || sizesRes.error;
    if (dbError) throw new Error(`Error consultando el catálogo: ${dbError.message}`);

    const products = new Map((productsRes.data ?? []).map((p) => [p.id, p]));
    const variants = new Map((variantsRes.data ?? []).map((v) => [v.id, v]));
    const sizes = new Map((sizesRes.data ?? []).map((s) => [s.id, Number(s.additional_cost || 0)]));

    let subtotal = 0;
    const pricedItems = items.map((item) => {
        const product = products.get(item.product_id);
        const variant = item.variant_id ? variants.get(item.variant_id) : undefined;

        if (
            !product ||
            product.active !== true ||
            product.deleted_at ||
            !variant ||
            variant.active !== true ||
            variant.product_id !== product.id ||
            (item.size_id && !sizes.has(item.size_id))
        ) {
            throw new OrderItemsError(UNAVAILABLE_MESSAGE);
        }

        const basePrice = Number(variant.price);
        if (!(basePrice > 0)) throw new OrderItemsError(UNAVAILABLE_MESSAGE);

        const unitPrice = basePrice + (item.size_id ? sizes.get(item.size_id) ?? 0 : 0);
        subtotal += unitPrice * item.quantity;

        return { ...item, variant_id: variant.id as string, unit_price: unitPrice };
    });

    return {
        items: pricedItems,
        products: [...products.values()].map(({ id, category_id, team_id }) => ({ id, category_id, team_id })),
        subtotal,
    };
}
