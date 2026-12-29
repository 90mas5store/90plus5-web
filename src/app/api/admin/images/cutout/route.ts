import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth/requireAdminApi';
import { CUTOUT_FREE_PARAM, CUTOUT_MAX_BYTES, CUTOUT_SOURCE_HEADER } from '@/lib/config/productPhoto';
import { CutoutError, removePhotoBackground } from '@/lib/images/removeBackground.server';

export const dynamic = 'force-dynamic';
// sharp necesita Node (no Edge); la IA puede tardar varios segundos
export const runtime = 'nodejs';
export const maxDuration = 60;

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Quita el fondo de una foto. POST con la imagen en el cuerpo → WebP transparente de las mismas medidas. */
export async function POST(request: Request) {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    const photo = Buffer.from(await request.arrayBuffer());
    if (photo.length === 0) return fail('Falta la foto', 400);
    if (photo.length > CUTOUT_MAX_BYTES) return fail('La foto pesa demasiado', 413);

    try {
        const { image, source } = await removePhotoBackground(photo, {
            signal: request.signal,
            freeOnly: new URL(request.url).searchParams.has(CUTOUT_FREE_PARAM),
        });
        return new Response(new Uint8Array(image), {
            headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'no-store', [CUTOUT_SOURCE_HEADER]: source },
        });
    } catch (error) {
        if (error instanceof CutoutError) return fail(error.message, error.status);
        if (!request.signal.aborted) console.error('[admin/images/cutout]', error);
        return fail('No se pudo quitar el fondo. Probá de nuevo.', 502);
    }
}
