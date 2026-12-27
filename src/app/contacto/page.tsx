import type { Metadata } from 'next';
import Link from 'next/link';
import InfoPage from '@/components/help/InfoPage';
import WhatsAppLink from '@/components/help/WhatsAppLink';
import { INFO_ROUTES } from '@/lib/config/routes';
import { CONTACT, SITE_CONFIG } from '@/lib/config/site';
import { legalIdentityRows } from '@/lib/config/storeIdentity';
import { getStoreIdentity } from '@/lib/helpSettings';
import { buildMetadata } from '@/lib/seo/buildMetadata';

// El horario y los datos legales salen del admin
export const revalidate = 3600;

export const metadata: Metadata = buildMetadata({
    title: 'Contacto',
    description: `Escribile a ${SITE_CONFIG.name} por WhatsApp al ${CONTACT.phoneDisplay} o por correo. Tienda en línea con sede en ${SITE_CONFIG.location}.`,
    path: INFO_ROUTES.contact,
});

const LINK = 'text-white underline decoration-white/40 underline-offset-4 hover:decoration-white';

export default async function ContactoPage() {
    const identity = await getStoreIdentity();
    const rows = [
        { label: 'Teléfono', value: <a href={`tel:${CONTACT.phone}`} className={LINK}>{CONTACT.phoneDisplay}</a> },
        { label: 'Correo', value: <a href={`mailto:${CONTACT.email}`} className={LINK}>{CONTACT.email}</a> },
        { label: 'Horario', value: identity.hours.charAt(0).toUpperCase() + identity.hours.slice(1) },
        { label: 'Sede', value: `${SITE_CONFIG.location}. Entregamos en persona o por mensajería; no hay tienda física.` },
        ...legalIdentityRows(identity),
    ];
    const shortcuts = [
        { href: INFO_ROUTES.tracking, label: 'Ver en qué va mi pedido' },
        { href: INFO_ROUTES.exchanges, label: 'Pedir un cambio de talla' },
        { href: INFO_ROUTES.defects, label: 'Reportar un defecto' },
        { href: INFO_ROUTES.help, label: 'Preguntas frecuentes' },
    ];

    return (
        <InfoPage title="Contacto" intro="WhatsApp es la forma más rápida. Si ya compraste, incluí tu código de pedido.">
            <div className="mt-5">
                <WhatsAppLink message="¡Hola! Quiero hacer una consulta.">Escribir por WhatsApp</WhatsAppLink>
            </div>
            <dl className="mt-8 divide-y divide-white/[0.08] border-y border-white/[0.08]">
                {rows.map(({ label, value }) => (
                    <div key={label} className="grid grid-cols-[6.5rem_1fr] gap-4 py-3.5 text-sm sm:text-base">
                        <dt className="text-neutral-400">{label}</dt>
                        <dd className="min-w-0 break-words text-white">{value}</dd>
                    </div>
                ))}
            </dl>
            <h2 className="mt-10 text-xl sm:text-2xl font-black tracking-tight">Resolvelo ahora</h2>
            <ul className="mt-2 grid sm:grid-cols-2 gap-x-8">
                {shortcuts.map(({ href, label }) => (
                    <li key={href}>
                        <Link href={href} className={`inline-flex min-h-11 items-center text-sm sm:text-base font-semibold ${LINK}`}>{label}</Link>
                    </li>
                ))}
            </ul>
        </InfoPage>
    );
}
