import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { extractGeoFromRequest } from '@/lib/analytics/geo';
import { isBotUserAgent, isDataCenterBotLocation } from '@/lib/analytics/exclusion';
import { z } from 'zod';

const eventSchema = z.object({
    event_type: z.enum([
        'page_view',
        'product_view',
        'search',
        'add_to_cart',
        'whatsapp_click',
        'matchday_view',
        'matchday_click',
        'checkout_start',
        'purchase',
    ]),
    path: z.string().max(500),
    referrer: z.string().max(1000).nullable().optional(),
    device: z.enum(['mobile', 'desktop', 'tablet']).optional(),
    session_id: z.string().max(100).optional(),
    metadata: z.record(z.string(), z.any()).optional(),
});

export async function POST(request: NextRequest) {
    try {
        const ip = getClientIp(request);
        // Rate limit amplio para permitir eventos legítimos de navegación (60 eventos por minuto por IP)
        const rl = await checkRateLimit(`analytics:${ip}`, 60, 60 * 1000);
        if (!rl.allowed) {
            return NextResponse.json({ ok: false, message: 'Rate limited' }, { status: 429 });
        }

        const body = await request.json().catch(() => null);
        const parse = eventSchema.safeParse(body);
        if (!parse.success) {
            return NextResponse.json({ ok: false, error: 'Invalid payload' }, { status: 400 });
        }

        const { event_type, path, referrer, device, session_id, metadata } = parse.data;

        // Extraer ubicación geográfica de los encabezados HTTP (Vercel, Cloudflare, etc.)
        const geo = extractGeoFromRequest(request);

        // No registrar eventos en rutas administrativas, dispositivos excluidos (Admin / Dueño),
        // bots de despliegue/indexación/IA (Google, Vercel, Meta, OpenAI, Higgsfield) o Data Centers en EE. UU.
        const userAgent = request.headers.get('user-agent') || '';
        const isBotOrAutomated =
            isBotUserAgent(userAgent) ||
            isDataCenterBotLocation(geo.country, geo.city);

        const isExcluded =
            request.cookies.get('90plus5_ignore_analytics')?.value === 'true' ||
            request.headers.get('x-ignore-analytics') === 'true' ||
            isBotOrAutomated;

        if (path.startsWith('/admin') || isExcluded) {
            return NextResponse.json({ ok: true, ignored: true });
        }

        const enrichedMetadata = {
            ...(metadata || {}),
            geo: {
                country: geo.country,
                city: geo.city,
                region: geo.region,
            },
        };

        const supabase = createAdminClient();

        // 1. Intentar insertar con las columnas de geolocalización
        const { error: insertError } = await supabase.from('analytics_events').insert({
            event_type,
            path: path.slice(0, 500),
            referrer: referrer ? referrer.slice(0, 1000) : null,
            device: device || 'desktop',
            session_id: session_id || 'anon_' + Math.random().toString(36).substring(2, 12),
            country: geo.country,
            city: geo.city,
            region: geo.region,
            metadata: enrichedMetadata,
        });

        // 2. Si las columnas aún no han sido migradas en Supabase (error de columna inexistente), fallback a insertar sin columnas
        if (insertError) {
            if (insertError.message?.includes('column') || insertError.code === '42703' || insertError.code === 'PGRST204') {
                const { error: fallbackError } = await supabase.from('analytics_events').insert({
                    event_type,
                    path: path.slice(0, 500),
                    referrer: referrer ? referrer.slice(0, 1000) : null,
                    device: device || 'desktop',
                    session_id: session_id || 'anon_' + Math.random().toString(36).substring(2, 12),
                    metadata: enrichedMetadata,
                });
                if (fallbackError) {
                    console.warn('[analytics/track] DB fallback write warning:', fallbackError.message);
                }
            } else {
                console.warn('[analytics/track] DB write warning:', insertError.message);
            }
        }

        return NextResponse.json({ ok: true });
    } catch (err: any) {
        console.error('[analytics/track] Unexpected error:', err);
        return NextResponse.json({ ok: true }); // Retornar 200 para que el cliente continúe sin fallos
    }
}
