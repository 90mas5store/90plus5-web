import { createClient } from '@/lib/supabase/middleware'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import {
    checkRateLimit,
    getClientIp,
    getRateLimitHeaders,
    getRateLimitTierForPath
} from '@/lib/rateLimit'
import { SITE_URL, PRODUCTION_URL, SITE_CONFIG } from '@/lib/config/site'
import { ADMIN_ROUTES } from '@/lib/config/routes'
import { isSecondFactorPending } from '@/lib/auth/mfa'
import { buildCatalogHref, resolveCatalogUrl, CATALOG_BASE_PATH } from '@/lib/seo/catalogRoutes'

/**
 * 🔐 Verifica si un usuario está en la whitelist de admins usando Service Role.
 * Esto NO puede ser bypaseado desde el cliente.
 */
async function isUserInAdminWhitelist(userId: string): Promise<boolean> {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
        console.error('❌ Missing SUPABASE_URL or SERVICE_ROLE_KEY for admin whitelist check');
        return false; // Fail closed: si no hay config, denegar acceso
    }

    const adminClient = createSupabaseClient(supabaseUrl, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false }
    });

    const { data, error } = await adminClient
        .from('admin_whitelist')
        .select('id')
        .eq('id', userId)
        .single();

    if (error || !data) {
        return false;
    }

    return true;
}

// 🌐 CONFIGURACIÓN DE CORS
function isOriginAllowed(origin: string | null, req?: NextRequest): boolean {
    if (!origin) return true; // Permite llamadas server-to-server o same-origin sin header Origin

    // Normalizar la URL de origen eliminando barras finales
    const normalizedOrigin = origin.replace(/\/$/, '');

    // 1. Same-origin: si el origen coincide con la URL de la propia petición o header Host
    if (req) {
        const reqOrigin = req.nextUrl.origin?.replace(/\/$/, '');
        if (reqOrigin && normalizedOrigin === reqOrigin) {
            return true;
        }

        const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
        if (host) {
            const hostClean = host.replace(/\/$/, '');
            if (normalizedOrigin === `https://${hostClean}` || normalizedOrigin === `http://${hostClean}`) {
                return true;
            }
        }
    }

    // 2. Despliegues en Vercel (*.vercel.app y VERCEL_URL)
    if (/^https:\/\/[a-zA-Z0-9-_.]+\.vercel\.app$/.test(normalizedOrigin)) {
        return true;
    }
    if (process.env.VERCEL_URL) {
        const vercelDomain = process.env.VERCEL_URL.replace(/\/$/, '');
        if (normalizedOrigin === `https://${vercelDomain}` || normalizedOrigin === `http://${vercelDomain}`) {
            return true;
        }
    }

    // 3. Orígenes explícitamente permitidos por env o defecto
    const siteUrl = SITE_URL;
    const allowedFromEnv = process.env.ALLOWED_ORIGINS
        ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim().replace(/\/$/, ''))
        : [];

    const defaultAllowedOrigins = [
        siteUrl,
        PRODUCTION_URL,
        `https://www.${SITE_CONFIG.domain}`,
        ...allowedFromEnv,
    ];

    if (defaultAllowedOrigins.includes(normalizedOrigin)) {
        return true;
    }

    // 4. Permitir orígenes de desarrollo/pruebas locales
    if (process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test') {
        if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(normalizedOrigin)) {
            return true;
        }
    }

    return false;
}

function getCorsHeaders(origin: string | null): Record<string, string> {
    const allowedOrigin = origin || SITE_URL;
    return {
        'Access-Control-Allow-Origin': allowedOrigin,
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, PATCH, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-CSRF-Token, X-Requested-With',
        'Access-Control-Allow-Credentials': 'true',
        'Access-Control-Max-Age': '86400',
    };
}

export async function middleware(req: NextRequest) {
    // 🔀 URLs limpias del catálogo (categoría → liga → equipo, siempre en minúsculas):
    //   /ligas/premier-league/liverpool?categoria=Futbol → 301 → /categorias/futbol/premier-league/liverpool
    //   /categorias/Futbol                               → 301 → /categorias/futbol
    //   /ligas/LaLiga                                    → 301 → /ligas/laliga
    //   /catalogo?categoria=Futbol&liga=premier-league   → 301 → /categorias/futbol/premier-league
    const isCatalogRoute =
        req.nextUrl.pathname === CATALOG_BASE_PATH ||
        /^\/(camisetas|ligas|marcas|categorias)\//.test(req.nextUrl.pathname)
    if (isCatalogRoute) {
        const href = buildCatalogHref(resolveCatalogUrl(req.nextUrl.pathname, req.nextUrl.searchParams))
        const target = new URL(href, req.url)
        if (target.pathname !== req.nextUrl.pathname) {
            return NextResponse.redirect(target, 301)
        }
        return NextResponse.next()
    }

    let res = NextResponse.next()
    const origin = req.headers.get('origin');

    // 0️⃣ PROTECCIÓN CORS PARA API (/api/*)
    if (req.nextUrl.pathname.startsWith('/api')) {
        // Excepción para webhooks y rutas públicas de solo lectura de partidos
        const isWebhook = req.nextUrl.pathname.startsWith('/api/webhooks');
        const isPublicMatches = req.nextUrl.pathname === '/api/live-matches' || req.nextUrl.pathname === '/api/matchday';

        if (!isWebhook) {
            if (!isPublicMatches && !isOriginAllowed(origin, req)) {
                console.warn(`🚫 Petición CORS bloqueada para el origen no autorizado: ${origin}`);
                return new NextResponse(
                    JSON.stringify({ success: false, error: 'CORS policy: Access denied for this origin' }),
                    { status: 403, headers: { 'Content-Type': 'application/json' } }
                );
            }

            // Manejo de Preflight request (OPTIONS) - No consume rate limit
            if (req.method === 'OPTIONS') {
                return new NextResponse(null, { status: 204, headers: getCorsHeaders(origin) });
            }

            // Adjuntar headers CORS a la respuesta permitida
            if (origin) {
                const corsHeaders = getCorsHeaders(origin);
                Object.entries(corsHeaders).forEach(([key, value]) => res.headers.set(key, value));
            }
        }

        // 🛡️ RATE LIMITING GLOBAL PARA /api/*
        const tierInfo = getRateLimitTierForPath(req.nextUrl.pathname);
        if (tierInfo) {
            const ip = getClientIp(req);
            const identifier = `api:${tierInfo.tier}:${ip}`;
            const result = await checkRateLimit(
                identifier,
                tierInfo.config.maxRequests,
                tierInfo.config.windowMs
            );

            const rateLimitHeaders = getRateLimitHeaders(result, tierInfo.config.maxRequests);

            // Adjuntar encabezados X-RateLimit-* a la respuesta
            Object.entries(rateLimitHeaders).forEach(([key, value]) => {
                res.headers.set(key, value);
            });

            if (!result.allowed) {
                console.warn(`🚫 Rate limit de API excedido para IP (${ip}) en ruta [${req.nextUrl.pathname}] - Tier: ${tierInfo.tier}`);

                const responseHeaders: Record<string, string> = {
                    'Content-Type': 'application/json',
                    ...rateLimitHeaders,
                };

                if (origin && isOriginAllowed(origin, req)) {
                    Object.assign(responseHeaders, getCorsHeaders(origin));
                }

                return new NextResponse(
                    JSON.stringify({
                        success: false,
                        error: 'Hiciste muchas consultas seguidas. Esperá un minuto y probá de nuevo.'
                    }),
                    { status: 429, headers: responseHeaders }
                );
            }
        }
    }

    // 1️⃣ PROTECCIÓN DE RUTA /admin
    if (req.nextUrl.pathname.startsWith('/admin')) {
        // Sin sesión solo se puede entrar al login y a aceptar una invitación
        if (req.nextUrl.pathname === ADMIN_ROUTES.login || req.nextUrl.pathname === ADMIN_ROUTES.invitation) {
            return res;
        }

        // ⚠️ /admin/update-password YA NO está excluido — se protege igual que cualquier ruta admin

        const { supabase, response } = await createClient(req)
        // Actualizamos 'res' con la respuesta que trae las cookies actualizadas de Supabase
        res = response;

        // 🔐 Paso 1: Verificar autenticación con getUser() (valida contra el servidor de Supabase)
        const { data: { user }, error } = await supabase.auth.getUser()

        // Si no hay usuario autenticado, redirigir al login
        if (error || !user) {
            return NextResponse.redirect(new URL('/admin/login', req.url))
        }

        // 🔐 Paso 2: Verificar que el usuario está en admin_whitelist (server-side, no bypasseable)
        const isAdmin = await isUserInAdminWhitelist(user.id);

        if (!isAdmin) {
            console.warn(`🚫 Usuario ${user.id} (${user.email}) intentó acceder a admin sin estar en whitelist`);

            // Cerrar sesión del usuario para evitar loops
            await supabase.auth.signOut();

            // Redirigir al login con mensaje de error
            const loginUrl = new URL('/admin/login', req.url);
            loginUrl.searchParams.set('error', 'access_denied');
            return NextResponse.redirect(loginUrl);
        }

        // 🔐 Paso 3: Si activó la verificación en dos pasos, falta el código de su app
        const { data: { session } } = await supabase.auth.getSession();
        const pending = isSecondFactorPending(user, session?.access_token);
        const onVerifyPage = req.nextUrl.pathname === ADMIN_ROUTES.verify;
        if (pending !== onVerifyPage) {
            return NextResponse.redirect(new URL(pending ? ADMIN_ROUTES.verify : ADMIN_ROUTES.home, req.url));
        }
    }

    return res
}

// ⚡ Configuración del Matcher
export const config = {
    matcher: [
        // Matcher combinado: Rutas Admin + API + redirección a URLs limpias del catálogo
        '/admin/:path*',
        '/api/:path*',
        '/catalogo',
        '/camisetas/:path*',
        '/ligas/:path*',
        '/marcas/:path*',
        '/categorias/:path*',
    ],
}

