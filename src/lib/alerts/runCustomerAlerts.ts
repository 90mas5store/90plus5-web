import type { SupabaseClient } from '@supabase/supabase-js';
import { getStoreDateParts } from '@/lib/analytics/timezone';
import type { StoreEmail } from '@/lib/communications/sendStoreEmail';
import {
    DAILY_ALERT_LIMIT,
    NEW_MODEL_DAYS,
    SAVED_CART_DAYS,
    type AlertKind,
    type CustomerAlertsSettings,
} from '@/lib/config/customerAlerts';
import { formatCutoff, getNextCutoff } from '@/lib/config/orderCycle';
import type { OrderPolicy } from '@/lib/config/orderPolicy';
import { CATALOG_BASE_PATH, catalogPathFor, entityMatches, entityUrlValue } from '@/lib/seo/catalogRoutes';
import { restoreCartItems, type SavedCartItem } from '@/lib/cart/savedCart';
import { restoreCartPath } from '@/lib/cart/savedCartLink';
import { getChosenModels, getNewestModels } from './closingProducts';
import { cartEmailProduct, composeAlert, modelEmailProduct } from './composeAlert';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export interface AlertsRun {
    sent: Record<AlertKind, number>;
    failed: number;
    /** Quedaron avisos para mañana por el tope diario. */
    limited: boolean;
}

interface RunOptions {
    db: SupabaseClient;
    settings: CustomerAlertsSettings;
    policy: OrderPolicy;
    send: (email: StoreEmail) => Promise<void>;
    restoreCart?: typeof restoreCartItems;
    now?: Date;
}

const list = (items: string[]) => new Intl.ListFormat('es', { type: 'conjunction' }).format(items);

function check<T>({ data, error }: { data: T | null; error: { message: string } | null }): T {
    if (error) throw new Error(error.message);
    return data as T;
}

/** Envía los avisos pendientes de hoy. Se puede repetir: lo ya enviado no se vuelve a enviar. */
export async function runCustomerAlerts({ db, settings, policy, send, restoreCart = restoreCartItems, now = new Date() }: RunOptions): Promise<AlertsRun> {
    const run: AlertsRun = { sent: { cart: 0, closing: 0, team: 0 }, failed: 0, limited: false };
    const ago = (ms: number) => new Date(now.getTime() - ms).toISOString();

    const unsubscribed = new Map(
        check(await db.from('email_unsubscribes').select('email, unsubscribed_at')).map(
            (row: { email: string; unsubscribed_at: string }) => [row.email.toLowerCase(), Date.parse(row.unsubscribed_at)]
        )
    );
    /** Pedir un aviso después de darse de baja vale como permiso nuevo. */
    const allows = (email: string, askedAt: string) => (unsubscribed.get(email) ?? 0) < Date.parse(askedAt);

    /**
     * Anota el aviso ANTES de enviarlo: si la tarea corre dos veces a la vez, la clave única
     * deja pasar solo a una. Si el correo falla, se borra la nota para intentarlo mañana.
     */
    async function deliver(kind: AlertKind, email: string, refs: string[], build: (newRefs: string[]) => StoreEmail) {
        if (run.sent.cart + run.sent.closing + run.sent.team + run.failed >= DAILY_ALERT_LIMIT) {
            run.limited = true;
            return false;
        }
        const claimed = check(
            await db
                .from('notification_log')
                .upsert(refs.map((ref) => ({ kind, email, ref })), { onConflict: 'kind,email,ref', ignoreDuplicates: true })
                .select('ref')
        ).map((row: { ref: string }) => row.ref);
        if (claimed.length === 0) return false;

        try {
            await send(build(claimed));
            run.sent[kind]++;
            return true;
        } catch (error) {
            console.error(`[customerAlerts] ${kind}`, error);
            run.failed++;
            await db.from('notification_log').delete().eq('kind', kind).eq('email', email).in('ref', claimed);
            return false;
        }
    }

    const compose = (kind: AlertKind, to: string, content: Parameters<typeof composeAlert>[2]): StoreEmail => ({
        ...composeAlert(kind, settings, content),
        to,
        unsubscribable: true,
    });

    // Se limpia siempre, aunque el aviso esté apagado: es lo que promete la política de privacidad
    check(await db.from('saved_carts').delete().lt('saved_at', ago(SAVED_CART_DAYS * DAY)));

    if (settings.cart.enabled) await remindCarts();
    if (settings.closing.enabled) await announceClosing();
    if (settings.team.enabled) await announceNewModels();
    return run;

    async function remindCarts() {
        const carts = check(
            await db
                .from('saved_carts')
                .select('id, email, items, saved_at')
                .is('reminded_at', null)
                .lte('saved_at', ago(settings.cart.hours * HOUR))
                .order('saved_at', { ascending: false })
        ) as Array<{ id: string; email: string; items: SavedCartItem[]; saved_at: string }>;
        if (carts.length === 0) return;

        const oldest = carts[carts.length - 1].saved_at;
        const orders = await db.from('orders').select('customer_email, created_at').gte('created_at', oldest);
        const lastOrder = new Map<string, number>();
        for (const { customer_email, created_at } of check(orders) as Array<{ customer_email: string | null; created_at: string }>) {
            const email = customer_email?.trim().toLowerCase();
            if (email) lastOrder.set(email, Math.max(lastOrder.get(email) ?? 0, Date.parse(created_at)));
        }

        const seen = new Set<string>();
        for (const cart of carts) {
            // El más reciente de cada cliente; los anteriores ya no cuentan
            if (seen.has(cart.email)) continue;
            seen.add(cart.email);

            const bought = (lastOrder.get(cart.email) ?? 0) >= Date.parse(cart.saved_at);
            if (bought || !allows(cart.email, cart.saved_at)) continue;
            // Con foto y precio de hoy; si ya nada se vende, no hay qué recordar
            const items = await restoreCart(db, cart.items);
            if (items.length === 0) continue;

            // Uno por mes y por correo, aunque alguien guarde muchos carritos
            const { year, month } = getStoreDateParts(now);
            const sent = await deliver('cart', cart.email, [`${year}-${month}`], () =>
                compose('cart', cart.email, {
                    products: items.map(cartEmailProduct),
                    path: restoreCartPath(cart.id),
                })
            );
            if (sent) check(await db.from('saved_carts').update({ reminded_at: now.toISOString() }).eq('id', cart.id));
        }
    }

    async function announceClosing() {
        const cutoff = getNextCutoff(policy, now);
        const today = getStoreDateParts(now);
        const daysLeft = Math.round((cutoff.getTime() - Date.UTC(today.year, today.month - 1, today.day)) / DAY);
        if (daysLeft < 1 || daysLeft > settings.closing.daysBefore) return;

        const subscribers = check(
            await db.from('customer_subscriptions').select('email, confirmed_at').eq('topic', 'closing').order('confirmed_at')
        ) as Array<{ email: string; confirmed_at: string }>;
        if (subscribers.length === 0) return;

        const chosen = await getChosenModels(db, settings.closing.productIds);
        const products = (chosen.length > 0 ? chosen : await getNewestModels(db)).map(modelEmailProduct);
        for (const { email, confirmed_at } of subscribers) {
            if (!allows(email, confirmed_at)) continue;
            await deliver('closing', email, [cutoff.toISOString().slice(0, 10)], () =>
                compose('closing', email, { variables: { cierre: formatCutoff(cutoff) }, highlight: formatCutoff(cutoff), products, path: CATALOG_BASE_PATH })
            );
        }
    }

    async function announceNewModels() {
        const [subscriptions, products] = await Promise.all([
            db.from('customer_subscriptions').select('email, team_slug, confirmed_at').eq('topic', 'team').order('confirmed_at'),
            db
                .from('products')
                .select('id, name, slug, image_url, created_at, teams!inner (id, name, slug)')
                .eq('active', true)
                .is('deleted_at', null)
                .gte('created_at', ago(NEW_MODEL_DAYS * DAY))
                .order('created_at', { ascending: false }),
        ]);
        const models = check(products) as unknown as Array<{
            id: string; name: string; slug: string; image_url: string | null; created_at: string; teams: { id: string; name: string; slug: string | null };
        }>;
        if (models.length === 0) return;

        const byEmail = new Map<string, Array<(typeof models)[number]>>();
        for (const { email, team_slug, confirmed_at } of check(subscriptions) as Array<{ email: string; team_slug: string; confirmed_at: string }>) {
            if (!allows(email, confirmed_at)) continue;
            const news = models.filter(({ teams, created_at }) => entityMatches(teams, team_slug) && Date.parse(created_at) > Date.parse(confirmed_at));
            if (news.length > 0) byEmail.set(email, [...(byEmail.get(email) ?? []), ...news]);
        }

        for (const [email, news] of byEmail) {
            await deliver('team', email, news.map(({ id }) => id), (newIds) => {
                const fresh = news.filter(({ id }) => newIds.includes(id));
                const teamNames = [...new Set(fresh.map(({ teams }) => teams.name))];
                const path =
                    fresh.length === 1
                        ? `/producto/${fresh[0].slug}`
                        : teamNames.length === 1
                          ? catalogPathFor('equipo', entityUrlValue(fresh[0].teams))
                          : CATALOG_BASE_PATH;
                return compose('team', email, { variables: { equipo: list(teamNames) }, products: fresh.map(modelEmailProduct), path });
            });
        }
    }
}
