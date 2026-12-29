import { writeAdminLog } from '@/lib/audit/writeAdminLog';
import { sendStoreEmail } from '@/lib/communications/sendStoreEmail';
import { ADMIN_LOG_LABELS } from '@/lib/config/adminLog';
import { ADMIN_ROUTES } from '@/lib/config/routes';
import { CONTACT, EMAIL_SITE_URL } from '@/lib/config/site';
import { createAdminClient } from '@/lib/supabase/admin';
import { formatDate, HONDURAS_TIMEZONE } from '@/lib/utils';
import type { PaymentSettingChange } from './paymentSettingsChange';

/** El correo de alertas de la tienda y todos los Super Admin, sin repetir. */
async function getAlertRecipients(): Promise<string[]> {
    const { data, error } = await createAdminClient().from('admin_whitelist').select('email').eq('role', 'super_admin');
    if (error) console.error('[cambio de pagos] No se pudieron leer los Super Admin:', error.message);
    const emails = [CONTACT.alertEmail, ...(data ?? []).map((row) => row.email as string)];
    return [...new Set(emails.filter(Boolean).map((email) => email.trim().toLowerCase()))];
}

/**
 * Registra el cambio y avisa por correo. El cambio ya está hecho: si algo falla aquí
 * se informa en el resultado, pero no se deshace.
 */
export async function recordPaymentSettingsChange(adminEmail: string, change: PaymentSettingChange): Promise<{ logged: boolean; alerted: boolean }> {
    const label = ADMIN_LOG_LABELS[change.action];

    const logged = await writeAdminLog(adminEmail, change.action, change.details).then(
        () => true,
        (error) => {
            console.error('[cambio de pagos] Sin registro:', error);
            return false;
        }
    );

    const results = await Promise.allSettled(
        (await getAlertRecipients()).map((to) =>
            sendStoreEmail({
                to,
                unsubscribable: false,
                subject: `${label}: ${change.subject}`,
                eyebrow: 'Alerta de seguridad',
                heading: `${label}: ${change.subject}`,
                body: [
                    `**${adminEmail}** hizo este cambio el ${formatDate(new Date().toISOString(), true, HONDURAS_TIMEZONE)}:`,
                    change.summary.join('\n'),
                    'Si no lo reconocés, entrá al panel por tu cuenta, corregí la cuenta y cambiá tu contraseña de inmediato: tus clientes podrían estar pagando a otra persona.',
                ].join('\n\n'),
                ctaLabel: 'Ver el registro',
                ctaUrl: `${EMAIL_SITE_URL}${ADMIN_ROUTES.activity}`,
                footerNote: 'Recibís este aviso porque administrás la tienda.',
            })
        )
    );
    for (const result of results) {
        if (result.status === 'rejected') console.error('[cambio de pagos] Aviso no enviado:', result.reason);
    }
    return { logged, alerted: results.some((result) => result.status === 'fulfilled') };
}
