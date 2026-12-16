import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminApi } from '@/lib/auth/requireAdminApi';
import { generateVariantsForObject, listOriginalsNeedingVariants } from '@/lib/images/generateVariants';
import { VARIANT_BUCKETS } from '@/lib/images/variants';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60;

/** Imágenes procesadas a la vez dentro de un lote */
const BACKFILL_CONCURRENCY = 4;

const bodySchema = z.object({
    bucket: z.enum(VARIANT_BUCKETS).default('products'),
    /** Cuántas imágenes procesar en esta llamada (cada una genera todas sus versiones) */
    batchSize: z.number().int().min(1).max(40).default(12),
});

/**
 * Procesa por lotes las imágenes que todavía no tienen versiones optimizadas.
 * Se llama repetidamente hasta que `remaining` sea 0. Es seguro re-ejecutarlo.
 */
export async function POST(request: NextRequest) {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    const parsed = bodySchema.safeParse((await request.json().catch(() => ({}))) ?? {});
    if (!parsed.success) {
        return NextResponse.json({ error: 'Parámetros inválidos' }, { status: 400 });
    }
    const { bucket, batchSize } = parsed.data;

    try {
        const pending = await listOriginalsNeedingVariants(bucket, true);
        const batch = pending.slice(0, batchSize);

        // Procesa en paralelo con un límite (evita saturar memoria/CPU con sharp)
        const results: Awaited<ReturnType<typeof generateVariantsForObject>>[] = [];
        for (let i = 0; i < batch.length; i += BACKFILL_CONCURRENCY) {
            const chunk = batch.slice(i, i + BACKFILL_CONCURRENCY);
            results.push(...(await Promise.all(chunk.map((path) => generateVariantsForObject(bucket, path)))));
        }

        const failed = results.filter((r) => r.status === 'error').length;
        return NextResponse.json({
            processed: results.length,
            failed,
            remaining: pending.length - results.length + failed,
            results,
        });
    } catch (err) {
        console.error('[admin/images/variants/backfill] Error:', err);
        return NextResponse.json({ error: 'No se pudo procesar el lote' }, { status: 500 });
    }
}
