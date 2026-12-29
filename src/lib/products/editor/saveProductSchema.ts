import { z } from 'zod';
import { PRODUCT_VERSIONS } from '@/lib/products/versionLabel';

const id = z.string().uuid();
const optionalText = z.string().trim().max(200).nullable();
/** La columna del precio de antes es `smallint`. */
const MAX_PRICE = 32000;
const price = z.number().min(0).max(MAX_PRICE);

export const saveProductSchema = z.object({
    id: id.nullable(),
    product: z.object({
        name: z.string().trim().min(1).max(200),
        description: z.string().max(5000),
        slug: z.string().trim().min(1).max(300),
        image_url: z.string().max(2000),
        team_id: id.nullable(),
        league_id: id.nullable(),
        category_id: id.nullable(),
        brand_id: id.nullable(),
        gender: z.enum(['man', 'woman', 'kid']).nullable(),
        active: z.boolean(),
        featured: z.boolean(),
        allows_customization: z.boolean(),
        sort_order: z.number().int().min(0),
        season: optionalText,
        model_group: optionalText,
        color_name: optionalText,
        color_hex: optionalText,
    }),
    variants: z
        .array(
            z.object({
                id: id.nullable(),
                version: z.enum(PRODUCT_VERSIONS),
                price,
                cost: price.nullable(),
                active: z.boolean(),
                original_price: price.int(),
                active_original_price: z.boolean(),
                size_ids: z.array(id).max(100),
            })
        )
        .max(20),
    league_ids: z.array(id).max(100),
    patch_ids: z.array(id).max(100),
    images: z.array(z.string().min(1).max(2000)).max(40),
    players: z.array(z.object({ id, sort_order: z.number().int() })).max(200),
});

export type SaveProductInput = Omit<z.input<typeof saveProductSchema>, 'variants' | 'product'> & {
    product: Omit<z.input<typeof saveProductSchema>['product'], 'gender'> & { gender: string | null };
    variants: (Omit<z.input<typeof saveProductSchema>['variants'][number], 'version'> & { version: string })[];
};
