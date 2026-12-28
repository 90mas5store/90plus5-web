import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAdminApi } from '@/lib/auth/requireAdminApi';
import { createAdminClient } from '@/lib/supabase/admin';
import { getCatalogRanking } from '@/lib/catalog/ranking.server';
import { requireProductDetails } from '@/lib/productDetailsSettings';
import { PRODUCT_DETAILS_KEY, productDetailsSchema } from '@/lib/config/productDetails';
import { isShoeProduct } from '@/lib/utils/shoeSizes';
import { COLOR_PRESETS, MAX_COLOR_NAME } from '@/lib/config/colors';
import { MAX_DESCRIPTION, MAX_NAME, MAX_TEXTS_PER_SAVE } from '@/lib/config/productTexts';

export const dynamic = 'force-dynamic';

const productTextsSchema = z.object({
    products: z
        .array(
            z.object({
                id: z.string().uuid(),
                name: z.string().trim().min(1, 'El nombre no puede quedar vacío').max(MAX_NAME),
                description: z.string().trim().max(MAX_DESCRIPTION),
                color: z.string().trim().max(MAX_COLOR_NAME),
            })
        )
        .min(1)
        .max(MAX_TEXTS_PER_SAVE),
});

const one = <T,>(value: unknown) => ((Array.isArray(value) ? value[0] : value) ?? null) as T | null;
const invalid = (error: z.ZodError) =>
    NextResponse.json({ error: error.issues[0]?.message || 'Datos inválidos' }, { status: 400 });

/** Textos de la ficha y productos activos, primero los que más se venden y se ven. */
export async function GET() {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    try {
        const [details, ranking, products] = await Promise.all([
            requireProductDetails(),
            getCatalogRanking(),
            createAdminClient()
                .from('products')
                .select('id, slug, name, description, color_name, season, image_url, teams(name), brands(name), categories(name, slug)')
                .eq('active', true)
                .order('name'),
        ]);
        if (products.error) throw products.error;

        const position = new Map(ranking.map((id, index) => [id, index]));
        return NextResponse.json({
            details,
            products: (products.data ?? [])
                .map((row) => {
                    const category = one<{ name: string; slug: string | null }>(row.categories);
                    return {
                        id: row.id as string,
                        slug: row.slug as string | null,
                        name: row.name as string,
                        description: (row.description as string | null) ?? '',
                        color: (row.color_name as string | null) ?? '',
                        season: row.season as string | null,
                        image: row.image_url as string | null,
                        owner:
                            one<{ name: string }>(row.teams)?.name ??
                            one<{ name: string }>(row.brands)?.name ??
                            '',
                        isShoe: isShoeProduct({
                            categoryName: category?.name,
                            categorySlug: category?.slug,
                            productName: row.name as string,
                        }),
                    };
                })
                .sort((a, b) => (position.get(a.id) ?? position.size) - (position.get(b.id) ?? position.size)),
        });
    } catch (error) {
        console.error('[admin/catalog/texts GET]', error);
        return NextResponse.json({ error: 'No se pudieron cargar los textos' }, { status: 500 });
    }
}

/** Guarda los textos comunes de la ficha. */
export async function POST(request: Request) {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    const parsed = productDetailsSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return invalid(parsed.error);

    const { error } = await createAdminClient()
        .from('store_settings')
        .upsert(
            {
                key: PRODUCT_DETAILS_KEY,
                value: parsed.data,
                description: 'Textos comunes de la ficha: versiones, personalización, cuidado y talla',
                updated_at: new Date().toISOString(),
            },
            { onConflict: 'key' }
        );
    if (error) {
        console.error('[admin/catalog/texts POST]', error);
        return NextResponse.json({ error: 'No se pudieron guardar los textos' }, { status: 500 });
    }

    revalidatePath('/', 'layout');
    return NextResponse.json({ success: true, details: parsed.data });
}

/** Muestra del color: se conserva la que ya tenga un nombre propio de la tienda. */
function colorFields(color: string) {
    if (!color) return { color_name: null, color_hex: null };
    const preset = COLOR_PRESETS.find(({ name }) => name.toLowerCase() === color.toLowerCase());
    return preset ? { color_name: preset.name, color_hex: preset.hex } : { color_name: color };
}

/** Guarda nombre, descripción y color de varios productos. Informa cuáles quedaron guardados. */
export async function PATCH(request: Request) {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    const parsed = productTextsSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return invalid(parsed.error);

    const db = createAdminClient();
    const results = await Promise.all(
        parsed.data.products.map(async ({ id, name, description, color }) => {
            const { error } = await db
                .from('products')
                .update({ name, description: description || null, ...colorFields(color) })
                .eq('id', id);
            if (error) console.error('[admin/catalog/texts PATCH]', id, error);
            return { id, ok: !error };
        })
    );

    const saved = results.filter((r) => r.ok).map((r) => r.id);
    if (saved.length > 0) revalidatePath('/', 'layout');
    return NextResponse.json({ saved }, { status: saved.length > 0 ? 200 : 500 });
}
