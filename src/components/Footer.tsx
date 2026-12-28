'use client';

import ConsentPreferencesButton from '@/components/legal/ConsentPreferencesButton';
import FooterLinks, { FOOTER_LINK } from '@/components/footer/FooterLinks';
import SocialIcon from '@/components/social/SocialIcon';
import { useOrderPolicy } from '@/context/OrderPolicyContext';
import { useSocialSettings } from '@/context/SocialSettingsContext';
import type { FooterData } from '@/lib/config/footer';
import { buildValueProposition } from '@/lib/config/orderPolicy';
import { paymentPillarText } from '@/lib/config/paymentCopy';
import { INFO_ROUTES } from '@/lib/config/routes';
import { CONTACT, SITE_CONFIG } from '@/lib/config/site';
import { getActiveNetworks } from '@/lib/config/socialLinks';
import { legalIdentityRows } from '@/lib/config/storeIdentity';
import { CATALOG_BASE_PATH } from '@/lib/seo/catalogRoutes';
import { getWhatsappLink } from '@/lib/whatsapp';

const HELP_LINKS = [
    { label: 'Preguntas frecuentes', href: INFO_ROUTES.help },
    { label: 'Rastrear pedido', href: INFO_ROUTES.tracking },
    { label: 'Mis pedidos', href: INFO_ROUTES.orders },
    { label: 'Envíos', href: INFO_ROUTES.shipping },
    { label: 'Cambios y reclamos', href: INFO_ROUTES.exchanges },
    { label: 'Contacto', href: INFO_ROUTES.contact },
];

const LEGAL_LINKS = [
    { label: 'Términos', href: INFO_ROUTES.terms },
    { label: 'Privacidad', href: INFO_ROUTES.privacy },
];

export default function Footer({ data: { leagues, payment, identity } }: { data: FooterData }) {
    const valueProposition = buildValueProposition(useOrderPolicy());
    const networks = getActiveNetworks(useSocialSettings());

    return (
        <footer className="border-t border-white/10 bg-[#07080a] px-4 sm:px-6 pt-10 pb-28 md:pb-12 text-neutral-300">
            <div className="mx-auto max-w-7xl">
                <div className="grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.2fr)]">
                    <div>
                        <p className="text-3xl font-black text-white">90<span className="text-primary">+</span>5</p>
                        <p className="mt-2 max-w-[42ch] text-sm leading-relaxed">
                            {valueProposition} Sede en {SITE_CONFIG.location}.
                        </p>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-8">
                        <FooterLinks title="Comprar" links={[...leagues, { label: 'Ver todo', href: CATALOG_BASE_PATH }]} />
                        <FooterLinks title="Ayuda" links={HELP_LINKS} />
                        <FooterLinks title="Legal" links={LEGAL_LINKS}>
                            <li>
                                <ConsentPreferencesButton className={`${FOOTER_LINK} cursor-pointer`}>Permiso de medición</ConsentPreferencesButton>
                            </li>
                        </FooterLinks>
                        <div>
                            <p className="mb-1 text-sm font-extrabold text-white">Hablemos</p>
                            <ul>
                                <li>
                                    <a href={getWhatsappLink({ message: '¡Hola! Quisiera más información.' })} target="_blank" rel="noopener noreferrer" className={FOOTER_LINK}>WhatsApp</a>
                                </li>
                                <li><a href={`tel:${CONTACT.phone}`} className={FOOTER_LINK}>{CONTACT.phoneDisplay}</a></li>
                                <li><a href={`mailto:${CONTACT.email}`} className={`${FOOTER_LINK} break-all`}>{CONTACT.email}</a></li>
                                <li className="mt-1.5 text-xs leading-relaxed text-neutral-400">Atendemos {identity.hours}</li>
                            </ul>
                        </div>
                    </div>
                </div>

                <div className="mt-8 flex flex-col md:flex-row md:items-center justify-between gap-x-10 gap-y-4 border-t border-white/[0.08] pt-6">
                    <div className="space-y-1 text-xs leading-relaxed text-neutral-400">
                        <p>Pagos: {paymentPillarText(payment)}</p>
                        {legalIdentityRows(identity).map(({ label, value }) => <p key={label}>{label}: {value}</p>)}
                        <p>© {new Date().getFullYear()} {SITE_CONFIG.name}</p>
                    </div>
                    {networks.length > 0 && (
                        <ul className="flex -ml-2.5 md:ml-0">
                            {networks.map(({ id, label, href }) => (
                                <li key={id}>
                                    <a
                                        href={href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label={label}
                                        className="flex h-11 w-11 items-center justify-center text-neutral-300 hover:text-white transition-colors"
                                    >
                                        <SocialIcon network={id} />
                                    </a>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </footer>
    );
}
