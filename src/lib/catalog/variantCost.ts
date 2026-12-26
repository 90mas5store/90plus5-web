import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Costo de proveedor por variante.
 *
 * Dato interno: vive en su propia tabla, solo para administradores (RLS `is_admin`).
 * Nunca pedirlo desde código de la tienda.
 */
const VARIANT_COSTS_TABLE = 'product_variant_costs';

/** Fragmento para anidar dentro de `product_variants ( … )` en un select del admin. */
export const VARIANT_COST_SELECT = `${VARIANT_COSTS_TABLE} (cost)` as const;

type CostRow = { cost: number | null };

export interface WithVariantCost {
    product_variant_costs?: CostRow | CostRow[] | null;
}

/** Costo de catálogo de la variante, o null si no está registrado. */
export function getVariantCost(variant: WithVariantCost | null | undefined): number | null {
    const relation = variant?.product_variant_costs;
    const cost = (Array.isArray(relation) ? relation[0] : relation)?.cost;
    return cost == null ? null : Number(cost);
}

export async function saveVariantCost(supabase: SupabaseClient, variantId: string, cost: number): Promise<void> {
    const { error } = await supabase
        .from(VARIANT_COSTS_TABLE)
        .upsert({ variant_id: variantId, cost }, { onConflict: 'variant_id' });
    if (error) throw new Error(`Error con el costo de la variante: ${error.message}`);
}

export async function fetchVariantCosts(
    supabase: SupabaseClient,
    variantIds: string[]
): Promise<Map<string, number | null>> {
    const { data, error } = await supabase
        .from(VARIANT_COSTS_TABLE)
        .select('variant_id, cost')
        .in('variant_id', variantIds);
    if (error) throw new Error(`Error con el costo de la variante: ${error.message}`);
    return new Map((data || []).map((r) => [r.variant_id, r.cost == null ? null : Number(r.cost)]));
}
