import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminApi } from '@/lib/auth/requireAdminApi';
import { compressInboxPhoto, generateVariantsForObject } from '@/lib/images/generateVariants';
import { masterPathFor, parseStoragePublicUrl, storagePublicUrl } from '@/lib/images/variants';

export const dynamic = 'force-dynamic';
// sharp necesita Node (no Edge) y algo de tiempo para fotos grandes
export const runtime = 'nodejs';
export const maxDuration = 60;

const bodySchema = z.object({
    /** URL pública devuelta por Supabase al subir */
    url: z.string().url(),
});

/**
 * Genera las versiones WebP de una imagen recién subida desde el admin.
 * Si es un PNG en espera, primero lo pasa a WebP y responde con la dirección final.
 * POST { url } → { status, path, url? }
 */
export async function POST(request: NextRequest) {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
        return NextResponse.json({ error: 'URL inválida' }, { status: 400 });
    }

    const ref = parseStoragePublicUrl(parsed.data.url);
    if (!ref) {
        return NextResponse.json({ error: 'La URL no es de Supabase Storage' }, { status: 400 });
    }

    if (masterPathFor(ref.bucket, ref.path)) {
        try {
            const path = await compressInboxPhoto(ref.bucket, ref.path);
            return NextResponse.json({ status: 'generated', path, url: storagePublicUrl({ ...ref, path }) });
        } catch (error) {
            console.error('[admin/images/variants] No se pasó a WebP:', ref.path, error);
            return NextResponse.json({ error: 'No se pudo preparar la foto' }, { status: 500 });
        }
    }

    const result = await generateVariantsForObject(ref.bucket, ref.path);
    if (result.status === 'error') {
        console.error('[admin/images/variants] Error:', result);
        return NextResponse.json({ error: result.reason || 'No se pudieron generar las versiones' }, { status: 500 });
    }

    return NextResponse.json(result);
}
