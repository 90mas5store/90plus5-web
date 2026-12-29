import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminUser } from '@/lib/auth/getAdminUser';
import { requireAdminApi } from '@/lib/auth/requireAdminApi';
import { refreshStore } from '@/lib/cache/refreshStore';
import { createAdminClient } from '@/lib/supabase/admin';
import { getCatalogRanking } from '@/lib/catalog/ranking.server';
import { isVariantEligible, parseStoragePublicUrl } from '@/lib/images/variants';
import { PHOTO_LOG } from '@/lib/config/productPhoto';

export const dynamic = 'force-dynamic';

type AdminClient = ReturnType<typeof createAdminClient>;

/** Solo fotos del almacenamiento de esta tienda. */
const isStorePhoto = (url: string) => {
    const ref = parseStoragePublicUrl(url);
    return ref !== null && ref.origin === process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, '') && isVariantEligible(ref.bucket, ref.path);
};

const size = z.number().finite();
const placementSchema = z.object({ x: size, y: size, width: size.positive(), height: size.positive() });
const storePhoto = z.string().refine(isStorePhoto, 'La foto nueva no está en el almacenamiento de la tienda');
const undoSchema = z.object({ id: z.string().uuid(), current: z.string().min(1) });
const changeSchema = undoSchema.extend({ next: storePhoto, placement: placementSchema.optional() });
const originalSchema = z.object({ photo: storePhoto, original: storePhoto, placement: placementSchema });

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const CHANGED_MEANWHILE = 'La foto de este producto cambió mientras tanto. Recargá la página para ver la actual.';
const ownerName = (value: unknown) => ((Array.isArray(value) ? value[0] : value) as { name?: string } | null)?.name;

/** Cambia la foto solo si sigue siendo la que el admin estaba viendo. */
async function swapPhoto(db: AdminClient, id: string, current: string, next: string) {
    const { data, error } = await db.from('products').update({ image_url: next })
        .eq('id', id).eq('image_url', current).select('id, name').maybeSingle();
    if (error) throw error;
    return data as { id: string; name: string } | null;
}

async function writeLog(db: AdminClient, action: string, details: object) {
    const user = await getAdminUser();
    const { error } = await db.from('admin_logs').insert({ admin_email: user?.email ?? '', action, details });
    if (error) throw error;
}

/**
 * Cambia la foto y deja constancia. Sin el registro no se podría deshacer,
 * así que si no se guarda, la foto vuelve a la anterior.
 */
async function changePhoto(action: string, id: string, before: string, after: string, extra: object = {}): Promise<NextResponse> {
    const db = createAdminClient();
    const product = await swapPhoto(db, id, before, after);
    if (!product) return fail(CHANGED_MEANWHILE, 409);

    try {
        await writeLog(db, action, { product_id: id, product: product.name, before, after, ...extra });
    } catch (error) {
        await swapPhoto(db, id, after, before);
        throw error;
    }
    await refreshStore();
    return NextResponse.json({ image: after });
}

/** Foto con fondo de la que salió `photo` y su lugar dentro del recorte, si se conocen. */
async function findOriginal(photo: string): Promise<NextResponse> {
    const { data, error } = await createAdminClient().from('admin_logs').select('details')
        .in('action', [PHOTO_LOG.updated, PHOTO_LOG.retouched]).eq('details->>after', photo)
        .order('created_at', { ascending: false }).limit(1).maybeSingle();
    if (error) {
        console.error('[admin/catalog/photos GET original]', error);
        return fail('No se pudo buscar la foto original', 500);
    }
    return NextResponse.json({ original: data?.details?.before ?? null, placement: data?.details?.placement ?? null });
}

/**
 * Productos activos con su foto, primero los que más se venden y se ven, y la anterior si se puede deshacer.
 * Con `?photo=` devuelve solo el original de esa foto.
 */
export async function GET(request: Request) {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    const photo = new URL(request.url).searchParams.get('photo');
    if (photo) return findOriginal(photo);

    try {
        const db = createAdminClient();
        const [ranking, products, changes] = await Promise.all([
            getCatalogRanking(),
            db.from('products').select('id, name, image_url, teams(name), brands(name)')
                .eq('active', true).is('deleted_at', null).not('image_url', 'is', null).neq('image_url', '').order('name'),
            db.from('admin_logs').select('details').eq('action', PHOTO_LOG.updated).order('created_at', { ascending: false }).limit(1000),
        ]);
        if (products.error) throw products.error;
        if (changes.error) throw changes.error;

        const previous = new Map((changes.data ?? []).map(({ details }) => [details?.after as string, details?.before as string]));
        const position = new Map(ranking.map((id, index) => [id, index]));
        return NextResponse.json({
            products: (products.data ?? [])
                .map((row) => ({
                    id: row.id as string,
                    name: row.name as string,
                    owner: ownerName(row.teams) ?? ownerName(row.brands) ?? '',
                    image: row.image_url as string,
                    previous: previous.get(row.image_url as string) ?? null,
                }))
                .sort((a, b) => (position.get(a.id) ?? position.size) - (position.get(b.id) ?? position.size)),
        });
    } catch (error) {
        console.error('[admin/catalog/photos GET]', error);
        return fail('No se pudieron cargar las fotos', 500);
    }
}

/** Recuerda de qué foto salió un recorte hecho en el editor, para poder retocarlo otro día. */
export async function POST(request: Request) {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    const parsed = originalSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail('Datos inválidos', 400);

    try {
        const { photo, original, placement } = parsed.data;
        await writeLog(createAdminClient(), PHOTO_LOG.retouched, { before: original, after: photo, placement });
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('[admin/catalog/photos POST]', error);
        return fail('No se pudo guardar la foto original', 500);
    }
}

/** Aprueba la foto nueva de un producto. */
export async function PATCH(request: Request) {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    const parsed = changeSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message || 'Datos inválidos', 400);

    try {
        const { id, current, next, placement } = parsed.data;
        return await changePhoto(PHOTO_LOG.updated, id, current, next, { placement });
    } catch (error) {
        console.error('[admin/catalog/photos PATCH]', error);
        return fail('No se pudo guardar la foto. La anterior sigue en la tienda.', 500);
    }
}

/** Deshace el cambio: vuelve a la foto anterior. */
export async function DELETE(request: Request) {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    const parsed = undoSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail('Datos inválidos', 400);

    try {
        const { id, current } = parsed.data;
        const { data, error } = await createAdminClient().from('admin_logs').select('details')
            .eq('action', PHOTO_LOG.updated).eq('details->>product_id', id).eq('details->>after', current)
            .order('created_at', { ascending: false }).limit(1).maybeSingle();
        if (error) throw error;
        const before = data?.details?.before as string | undefined;
        if (!before) return fail('No hay una foto anterior guardada para este producto', 404);
        return await changePhoto(PHOTO_LOG.restored, id, current, before);
    } catch (error) {
        console.error('[admin/catalog/photos DELETE]', error);
        return fail('No se pudo recuperar la foto anterior', 500);
    }
}
