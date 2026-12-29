import type { SupabaseClient } from '@supabase/supabase-js';
import { getVariantCost, VARIANT_COST_SELECT } from '@/lib/catalog/variantCost';
import { formatPrice } from '@/lib/products/price';
import { formatVersionLabel } from '@/lib/products/versionLabel';

/** Para el registro de actividad: cómo está un producto y qué cambió entre dos momentos. */

const SELECT = `
    name, active, featured, image_url, description, season, model_group, color_name,
    teams (name), brands (name), leagues!products_league_id_fkey (name), categories (name),
    product_variants (id, version, price, original_price, active_original_price, active, ${VARIANT_COST_SELECT}, variant_sizes (active, sizes (label)))
`;

export interface ProductSnapshot {
    name: string;
    owner: string | null;
    image: string | null;
    /** Etiqueta y valor ya escrito, para comparar y mostrar. */
    fields: Record<string, string>;
    description: string;
    versions: { id: string; label: string; fields: Record<string, string> }[];
}

export interface Change {
    label: string;
    before: string;
    after: string;
}

const NONE = 'nada';
const yesNo = (value: unknown) => (value ? 'sí' : 'no');
const money = (value: unknown) => (value === null || value === undefined ? NONE : `L ${formatPrice(Number(value))}`);
const nameOf = (value: unknown): string => ((Array.isArray(value) ? value[0] : value) as { name?: string } | null)?.name || NONE;

/** Null si no se pudo leer: el registro nunca impide guardar. */
export async function readProductSnapshot(supabase: SupabaseClient, id: string): Promise<ProductSnapshot | null> {
    try {
        const { data, error } = await supabase.from('products').select(SELECT).eq('id', id).maybeSingle();
        if (error) throw error;
        return data ? toSnapshot(data) : null;
    } catch (error) {
        console.error('[registro de actividad] producto', error);
        return null;
    }
}

export function toSnapshot(row: any): ProductSnapshot {
    const team = nameOf(row.teams);
    const brand = nameOf(row.brands);
    return {
        name: row.name,
        owner: team !== NONE ? team : brand !== NONE ? brand : null,
        image: row.image_url || null,
        description: row.description ?? '',
        fields: {
            Nombre: row.name,
            'Visible en la tienda': yesNo(row.active),
            Destacado: yesNo(row.featured),
            Equipo: team,
            Marca: brand,
            Liga: nameOf(row.leagues),
            Categoría: nameOf(row.categories),
            Temporada: row.season || NONE,
            Color: row.color_name || NONE,
        },
        versions: (row.product_variants ?? []).map((variant: any) => ({
            id: variant.id,
            label: formatVersionLabel(variant.version),
            fields: {
                Precio: money(variant.price),
                Costo: money(getVariantCost(variant)),
                'Precio de antes': variant.active_original_price ? money(variant.original_price) : NONE,
                Tallas:
                    (variant.variant_sizes ?? [])
                        .filter((size: any) => size.active !== false)
                        .map((size: any) => (Array.isArray(size.sizes) ? size.sizes[0] : size.sizes)?.label)
                        .filter(Boolean)
                        .sort()
                        .join(', ') || NONE,
                'A la venta': yesNo(variant.active !== false),
            },
        })),
    };
}

const compare = (before: Record<string, string>, after: Record<string, string>, suffix = ''): Change[] =>
    Object.keys(after)
        .filter((label) => before[label] !== after[label])
        .map((label) => ({ label: `${label}${suffix}`, before: before[label], after: after[label] }));

export function productChanges(before: ProductSnapshot, after: ProductSnapshot): Change[] {
    // Con una sola versión no hace falta decir cuál
    const suffix = (label: string) => (after.versions.length > 1 ? ` (${label})` : '');
    const previous = new Map(before.versions.map((version) => [version.id, version]));
    const kept = new Set(after.versions.map((version) => version.id));

    return [
        ...after.versions.flatMap((version) => {
            const old = previous.get(version.id);
            return old
                ? compare(old.fields, version.fields, suffix(version.label))
                : [{ label: `Versión ${version.label}`, before: NONE, after: version.fields.Precio }];
        }),
        ...before.versions.filter((version) => !kept.has(version.id)).map((version) => ({ label: `Versión ${version.label}`, before: version.fields.Precio, after: 'quitada' })),
        ...compare(before.fields, after.fields),
        ...(before.description !== after.description ? [{ label: 'Descripción', before: 'texto anterior', after: 'texto nuevo' }] : []),
    ];
}

/** Datos con los que el registro muestra un producto. */
export const productDetails = (id: string, product: ProductSnapshot) => ({
    product_id: id,
    product: product.name,
    owner: product.owner,
    image: product.image,
});
