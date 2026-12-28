import { NextResponse, type NextRequest } from 'next/server';
import { INFO_ROUTES } from '@/lib/config/routes';
import { ORDERS_COOKIE, ORDERS_SESSION_DAYS } from '@/lib/orders/customerAccess';
import { openToken, sealToken } from '@/lib/security/sealedToken';

export const dynamic = 'force-dynamic';

/** Cambia el enlace del correo por una cookie y deja la dirección limpia, sin el código. */
export async function GET(request: NextRequest) {
    const email = openToken('orders-link', request.nextUrl.searchParams.get('t'))?.email;
    const target = new URL(email ? INFO_ROUTES.orders : `${INFO_ROUTES.orders}?vencido=1`, request.url);
    const response = NextResponse.redirect(target, 303);
    response.headers.set('Cache-Control', 'no-store');
    response.headers.set('Referrer-Policy', 'no-referrer');
    if (email) {
        const maxAge = ORDERS_SESSION_DAYS * 24 * 60 * 60;
        response.cookies.set(ORDERS_COOKIE, sealToken('orders-session', { email }, maxAge), {
            httpOnly: true,
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
            path: INFO_ROUTES.orders,
            maxAge,
        });
    }
    return response;
}
