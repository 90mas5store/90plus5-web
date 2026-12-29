import type { AlertsReadiness } from '@/lib/config/customerAlerts';

/** Lo que falta fuera del panel para poder encender los avisos. */
export default function MissingSetup({ readiness }: { readiness: AlertsReadiness }) {
    const pending = [
        !readiness.tables && <>Aplicar <code className="break-all">supabase/migrations/20261231_customer_alerts.sql</code> en la base de datos.</>,
        !readiness.schedule && <>Crear <code>CRON_SECRET</code> en las variables de Vercel, con un texto largo al azar, y volver a publicar.</>,
        !readiness.email && <>Configurar <code>RESEND_API_KEY</code> en Vercel.</>,
    ].filter(Boolean);
    return (
        <div className="mb-4 border-b border-white/[0.06] pb-4">
            <p className="text-sm font-bold text-amber-300">Antes de encenderlos falta:</p>
            <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-sm text-neutral-300">
                {pending.map((step, index) => (
                    <li key={index}>{step}</li>
                ))}
            </ol>
        </div>
    );
}
