import { describe, it, expect, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { fetchVariantCosts, getVariantCost, saveVariantCost } from '@/lib/catalog/variantCost';
import { toSale } from '@/lib/accounting/sales';
import { INITIAL_DELIVERY_COSTS } from '@/lib/config/accounting';

describe('variantCost', () => {
    it('lee el costo como objeto o arreglo y distingue 0 de "sin registrar"', () => {
        expect(getVariantCost({ product_variant_costs: { cost: 450 } })).toBe(450);
        expect(getVariantCost({ product_variant_costs: [{ cost: 450 }] })).toBe(450);
        expect(getVariantCost({ product_variant_costs: { cost: 0 } })).toBe(0);
        expect(getVariantCost({ product_variant_costs: { cost: null } })).toBeNull();
        expect(getVariantCost({ product_variant_costs: [] })).toBeNull();
        expect(getVariantCost({ product_variant_costs: null })).toBeNull();
        expect(getVariantCost(null)).toBeNull();
    });

    it('propaga el error al guardar o leer en lugar de perder el costo en silencio', async () => {
        const denied = { message: 'permission denied' };
        const client = {
            from: () => ({
                upsert: vi.fn().mockResolvedValue({ error: denied }),
                select: () => ({ in: vi.fn().mockResolvedValue({ data: null, error: denied }) }),
            }),
        } as unknown as SupabaseClient;

        await expect(saveVariantCost(client, 'v1', 450)).rejects.toThrow(denied.message);
        await expect(fetchVariantCosts(client, ['v1'])).rejects.toThrow(denied.message);
    });

    it('Contabilidad usa el costo de catálogo cuando el pedido no lo congeló', () => {
        const order = (cost: number | null) => ({
            id: '1',
            created_at: '2026-01-02T18:00:00Z',
            status: 'completed',
            total_amount: 950,
            subtotal: 950,
            discount_amount: 0,
            customer_name: 'Ana',
            order_items: [
                { quantity: 2, unit_price: 475, product_variants: { product_variant_costs: { cost } }, products: null },
            ],
            payments: [],
        });
        expect(toSale(order(300), INITIAL_DELIVERY_COSTS)).toMatchObject({ shirtsCost: 600, uncosted: 0, profit: 350 });
        // Sin costo no se inventa una ganancia
        expect(toSale(order(null), INITIAL_DELIVERY_COSTS)).toMatchObject({ shirtsCost: 0, uncosted: 950, profit: 0 });
    });
});
