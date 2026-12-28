import type { Metadata } from 'next';
import Link from 'next/link';
import HelpItems from '@/components/help/HelpItems';
import InfoPage from '@/components/help/InfoPage';
import WhatsAppLink from '@/components/help/WhatsAppLink';
import { HELP_TOPIC_LINKS, flattenHelp } from '@/lib/config/helpCenter';
import { INFO_ROUTES } from '@/lib/config/routes';
import { SITE_CONFIG } from '@/lib/config/site';
import { getHelpTopics } from '@/lib/helpSettings';
import { buildFaqJsonLd } from '@/lib/seo/catalogJsonLd';
import { buildMetadata } from '@/lib/seo/buildMetadata';

// Los textos y las reglas salen del admin
export const revalidate = 3600;

export const metadata: Metadata = buildMetadata({
    title: 'Ayuda y preguntas frecuentes',
    description: `Cómo pedir tu camisa por encargo en ${SITE_CONFIG.country}: pagos, tiempos de entrega, envíos, tallas, cambios y seguimiento.`,
    path: INFO_ROUTES.help,
});

const LINK = 'text-sm font-semibold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white';

export default async function AyudaPage() {
    const topics = await getHelpTopics();

    return (
        <InfoPage title="Ayuda" intro="Elegí un tema para ir directo a la respuesta.">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(buildFaqJsonLd(flattenHelp(topics))).replace(/</g, '\\u003c') }}
            />
            <nav aria-label="Temas de ayuda" className="mt-5">
                <ul className="grid grid-cols-2 sm:grid-cols-3 gap-x-6">
                    {topics.map(({ id, title }) => (
                        <li key={id}>
                            <a href={`#${id}`} className={`inline-flex min-h-11 items-center ${LINK}`}>{title}</a>
                        </li>
                    ))}
                </ul>
            </nav>

            {topics.map(({ id, title, items }) => {
                const link = HELP_TOPIC_LINKS[id];
                return (
                    <section
                        key={id}
                        id={id}
                        aria-labelledby={`${id}-titulo`}
                        className="mt-10 scroll-mt-[calc(var(--header-height,4.5rem)+1rem)]"
                    >
                        <h2 id={`${id}-titulo`} className="mb-3 text-xl sm:text-2xl font-black tracking-tight">{title}</h2>
                        <HelpItems items={items} />
                        {link && (
                            <Link href={link.href} className={`mt-1 inline-flex min-h-11 items-center ${LINK}`}>{link.label}</Link>
                        )}
                    </section>
                );
            })}

            <section aria-labelledby="ayuda-directa" className="mt-12">
                <h2 id="ayuda-directa" className="text-xl sm:text-2xl font-black tracking-tight">¿No encontraste tu respuesta?</h2>
                <p className="mt-1 mb-4 text-sm sm:text-base text-neutral-300">Escribinos y te respondemos antes de que pagués nada.</p>
                <WhatsAppLink message="¡Hola! Tengo una duda que no encontré en la página de ayuda.">Preguntar por WhatsApp</WhatsAppLink>
            </section>
        </InfoPage>
    );
}
