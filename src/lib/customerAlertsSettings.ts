import { createAdminClient } from '@/lib/supabase/admin';
import {
    CUSTOMER_ALERTS_KEY,
    INITIAL_CUSTOMER_ALERTS,
    NO_ALERTS,
    customerAlertsSchema,
    isReady,
    type AlertsReadiness,
    type AvailableAlerts,
    type CustomerAlertsSettings,
} from '@/lib/config/customerAlerts';

/** Avisos guardados en el admin. Lanza un error si no se pueden leer. */
export async function requireCustomerAlerts(): Promise<CustomerAlertsSettings> {
    const { data, error } = await createAdminClient()
        .from('store_settings')
        .select('value')
        .eq('key', CUSTOMER_ALERTS_KEY)
        .maybeSingle();

    if (error) throw new Error(`No se pudieron leer los avisos: ${error.message}`);
    return data?.value ? customerAlertsSchema.parse(data.value) : INITIAL_CUSTOMER_ALERTS;
}

export async function getAlertsReadiness(): Promise<AlertsReadiness> {
    const db = createAdminClient();
    const checks = await Promise.all(
        ['customer_subscriptions', 'saved_carts', 'notification_log'].map((table) => db.from(table).select('email').limit(1))
    );
    return {
        tables: checks.every(({ error }) => !error),
        schedule: Boolean(process.env.CRON_SECRET),
        email: Boolean(process.env.RESEND_API_KEY),
    };
}

/** En desarrollo, CUSTOMER_ALERTS_PREVIEW=1 los muestra sin encenderlos. En producción no hace nada. */
const isPreview = () => process.env.NODE_ENV === 'development' && process.env.CUSTOMER_ALERTS_PREVIEW === '1';

/** Qué se le puede ofrecer al cliente. Ante la duda, nada: no se promete un aviso que no saldría. */
export async function getAvailableAlerts(): Promise<AvailableAlerts> {
    if (isPreview()) return { cart: true, closing: true, team: true };
    try {
        const settings = await requireCustomerAlerts();
        const available = {
            cart: settings.cart.enabled,
            closing: settings.closing.enabled,
            team: settings.team.enabled,
        };
        if (!Object.values(available).some(Boolean)) return NO_ALERTS;
        return isReady(await getAlertsReadiness()) ? available : NO_ALERTS;
    } catch (error) {
        console.error('[customerAlerts]', error);
        return NO_ALERTS;
    }
}
