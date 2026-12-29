import { NextResponse } from 'next/server';
import { getChosenModels, getNewestModels } from '@/lib/alerts/closingProducts';
import { requireAdminApi } from '@/lib/auth/requireAdminApi';
import { refreshStore } from '@/lib/cache/refreshStore';
import { ALERT_KINDS, CUSTOMER_ALERTS_KEY, customerAlertsSchema, isReady, type AlertSamples } from '@/lib/config/customerAlerts';
import { formatCutoff, getNextCutoff } from '@/lib/config/orderCycle';
import { getAlertsReadiness, requireCustomerAlerts } from '@/lib/customerAlertsSettings';
import { getOrderPolicy } from '@/lib/orderPolicySettings';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

/** Cuántos lo pidieron y cuántos se enviaron en los últimos 30 días. */
async function getAlertStats() {
    const db = createAdminClient();
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const count = async (query: PromiseLike<{ count: number | null }>) => (await query).count ?? 0;
    const sentOf = (kind: string) =>
        count(db.from('notification_log').select('email', { count: 'exact', head: true }).eq('kind', kind).gte('sent_at', since));
    const askedFor = (topic: string) =>
        count(db.from('customer_subscriptions').select('email', { count: 'exact', head: true }).eq('topic', topic));

    const [cartAsked, closingAsked, teamAsked, ...sent] = await Promise.all([
        count(db.from('saved_carts').select('id', { count: 'exact', head: true }).is('reminded_at', null)),
        askedFor('closing'),
        askedFor('team'),
        ...ALERT_KINDS.map(sentOf),
    ]);
    return {
        cart: { asked: cartAsked, sent: sent[0] },
        closing: { asked: closingAsked, sent: sent[1] },
        team: { asked: teamAsked, sent: sent[2] },
    };
}

const SAMPLE_PRODUCTS = 12;

/** Lo último de la tienda, para que la vista previa se vea como un correo de verdad. */
async function getSamples(closingIds: string[]): Promise<AlertSamples> {
    const db = createAdminClient();
    const [{ data, error }, policy, closingAutomatic, closingChosen] = await Promise.all([
        db
            .from('products')
            .select('id, name, slug, image_url, teams!inner (name), product_variants!inner (price)')
            .eq('active', true)
            .is('deleted_at', null)
            .eq('product_variants.active', true)
            .not('image_url', 'is', null)
            .order('created_at', { ascending: false })
            .limit(SAMPLE_PRODUCTS),
        getOrderPolicy(),
        getNewestModels(db),
        getChosenModels(db, closingIds),
    ]);
    if (error) console.error('[admin/settings/customer-alerts] ejemplos', error);
    const rows = (data ?? []) as unknown as Array<Omit<AlertSamples['products'][number], 'price'> & { product_variants: Array<{ price: number }> }>;
    return {
        products: rows.map(({ product_variants, ...product }) => ({ ...product, price: Math.min(...product_variants.map(({ price }) => price)) })),
        closing: formatCutoff(getNextCutoff(policy)),
        closingAutomatic,
        closingChosen,
    };
}

export async function GET() {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    try {
        const settings = await requireCustomerAlerts();
        const [readiness, samples] = await Promise.all([getAlertsReadiness(), getSamples(settings.closing.productIds)]);
        return NextResponse.json({ settings, readiness, samples, stats: readiness.tables ? await getAlertStats() : null });
    } catch (error) {
        console.error('[admin/settings/customer-alerts GET]', error);
        return NextResponse.json({ error: 'No se pudieron cargar los avisos' }, { status: 500 });
    }
}

export async function POST(request: Request) {
    const unauthorized = await requireAdminApi();
    if (unauthorized) return unauthorized;

    const parsed = customerAlertsSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Datos inválidos' }, { status: 400 });
    }
    // No se le ofrece al cliente un aviso que no saldría
    if (ALERT_KINDS.some((kind) => parsed.data[kind].enabled) && !isReady(await getAlertsReadiness())) {
        return NextResponse.json({ error: 'Falta terminar la configuración antes de encender avisos' }, { status: 409 });
    }

    const { error } = await createAdminClient()
        .from('store_settings')
        .upsert(
            {
                key: CUSTOMER_ALERTS_KEY,
                value: parsed.data,
                description: 'Avisos automáticos por correo: carrito, cierre y modelos nuevos',
                updated_at: new Date().toISOString(),
            },
            { onConflict: 'key' }
        );
    if (error) {
        console.error('[admin/settings/customer-alerts POST]', error);
        return NextResponse.json({ error: 'No se pudieron guardar los avisos' }, { status: 500 });
    }

    await refreshStore();
    return NextResponse.json({ success: true, settings: parsed.data });
}
