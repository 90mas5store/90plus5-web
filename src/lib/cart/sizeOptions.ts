import { sortStorefrontSizes } from '@/lib/utils/shoeSizes';

export interface CartSizeOption {
    id: string;
    label: string;
    /** Precio de la prenda en esta talla (versión + recargo de talla). */
    price: number;
}

type SizeRow = { id: string; label: string; additional_cost: number | null; sort_order: number | null };

/** Tallas activas de una versión con su precio vigente, para cambiar la talla desde el carrito. */
export async function fetchVariantSizes(variantId: string): Promise<CartSizeOption[]> {
    // Solo al editar: el carrito está en todas las páginas y no debe arrastrar el acceso a los datos
    const { supabase } = await import('@/lib/supabase/client');
    const [variantRes, sizesRes] = await Promise.all([
        supabase.from('product_variants').select('price').eq('id', variantId).eq('active', true).maybeSingle(),
        supabase
            .from('variant_sizes')
            .select('sizes!inner(id, label, additional_cost, sort_order, active)')
            .eq('variant_id', variantId)
            .eq('active', true)
            .eq('sizes.active', true),
    ]);

    const error = variantRes.error || sizesRes.error;
    if (error) throw error;
    if (!variantRes.data) return [];

    const basePrice = Number(variantRes.data.price);
    const sizes = (sizesRes.data ?? []).map((row: { sizes: unknown }) =>
        (Array.isArray(row.sizes) ? row.sizes[0] : row.sizes) as SizeRow
    );
    return sortStorefrontSizes<SizeRow>(sizes).map((size) => ({
        id: size.id,
        label: size.label,
        price: basePrice + Number(size.additional_cost || 0),
    }));
}
