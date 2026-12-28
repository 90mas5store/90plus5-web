import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { NextResponse } from 'next/server';
import { BANNER_COPY_MODEL, BANNER_COPY_SYSTEM, bannerCopyRequestSchema, bannerCopySchema, buildBannerCopyPrompt, keepAllowedCopy } from '@/lib/ai/bannerCopy';
import { requireAdminApi } from '@/lib/auth/requireAdminApi';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const RETRY = 'La IA no pudo proponer textos esta vez. Probá de nuevo o cambiá el contexto.';

export async function POST(request: Request) {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;
    if (!process.env.ANTHROPIC_API_KEY) return fail('Falta la clave ANTHROPIC_API_KEY en Vercel para usar la IA.', 503);

    const input = bannerCopyRequestSchema.safeParse(await request.json().catch(() => null));
    if (!input.success) return fail(input.error.issues[0]?.message ?? 'Datos inválidos', 400);

    try {
        const response = await new Anthropic({ timeout: 45_000, maxRetries: 0 }).beta.messages.parse({
            // Si el modelo rechaza el pedido por error, la API lo intenta con otro
            betas: ['server-side-fallback-2026-07-01'],
            fallbacks: 'default',
            model: BANNER_COPY_MODEL,
            max_tokens: 4000,
            system: BANNER_COPY_SYSTEM,
            messages: [{ role: 'user', content: buildBannerCopyPrompt(input.data) }],
            output_config: { effort: 'low', format: betaZodOutputFormat(bannerCopySchema) },
        });
        const options = response.stop_reason === 'end_turn' ? keepAllowedCopy(response.parsed_output?.options ?? []) : [];
        return options.length > 0 ? NextResponse.json({ options }) : fail(RETRY, 502);
    } catch (error) {
        console.error('[admin/ai/banner-copy]', error);
        if (error instanceof Anthropic.AuthenticationError) return fail('La clave de la IA no es válida. Revisala en Vercel.', 502);
        if (error instanceof Anthropic.RateLimitError) return fail('Se llegó al límite de uso de la IA. Esperá un minuto.', 429);
        return fail(RETRY, 502);
    }
}
