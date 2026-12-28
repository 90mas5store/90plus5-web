import { NextResponse } from 'next/server';
import { z } from 'zod';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';

export const publicEmailSchema = z.string().trim().toLowerCase().max(254).email('Escribí un correo válido');

const MINUTE = 60_000;

/** Formularios públicos que envían correos: límite por conexión y por destinatario. */
export async function limitEmailForm(request: Request, form: string, email: string): Promise<NextResponse | null> {
    const [byIp, byEmail] = await Promise.all([
        checkRateLimit(`${form}:ip:${getClientIp(request)}`, 5, 10 * MINUTE),
        checkRateLimit(`${form}:email:${email}`, 3, 60 * MINUTE),
    ]);
    if (byIp.allowed && byEmail.allowed) return null;
    return NextResponse.json({ error: 'Ya hiciste varios intentos. Esperá unos minutos y probá de nuevo.' }, { status: 429 });
}
