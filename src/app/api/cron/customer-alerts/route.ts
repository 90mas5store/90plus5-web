import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { runCustomerAlerts } from '@/lib/alerts/runCustomerAlerts';
import { sendStoreEmail } from '@/lib/communications/sendStoreEmail';
import { ALERT_KINDS } from '@/lib/config/customerAlerts';
import { requireCustomerAlerts } from '@/lib/customerAlertsSettings';
import { requireOrderPolicy } from '@/lib/orderPolicySettings';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Vercel manda `Authorization: Bearer CRON_SECRET`. Sin la clave configurada, nadie puede correrla. */
function isAuthorized(request: Request): boolean {
    const secret = process.env.CRON_SECRET;
    if (!secret) return false;
    const hash = (value: string) => crypto.createHash('sha256').update(value).digest();
    return crypto.timingSafeEqual(hash(request.headers.get('authorization') ?? ''), hash(`Bearer ${secret}`));
}

/** Tarea diaria (vercel.json): recordatorios de carrito, cierre de pedidos y modelos nuevos. */
export async function GET(request: Request) {
    if (!isAuthorized(request)) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

    try {
        const settings = await requireCustomerAlerts();
        const db = createAdminClient();
        if (!ALERT_KINDS.some((kind) => settings[kind].enabled)) {
            // Sin las tablas no hay nada que limpiar; con ellas, la limpieza corre igual
            const { error } = await db.from('saved_carts').select('id').limit(1);
            if (error) return NextResponse.json({ skipped: 'avisos apagados' });
        }
        const run = await runCustomerAlerts({ db, settings, policy: await requireOrderPolicy(), send: sendStoreEmail });
        return NextResponse.json(run);
    } catch (error) {
        console.error('[cron/customer-alerts]', error);
        return NextResponse.json({ error: 'No se pudieron enviar los avisos' }, { status: 500 });
    }
}
