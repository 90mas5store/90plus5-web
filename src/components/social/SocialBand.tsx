'use client';

import { useId } from 'react';
import { useSocialSettings } from '@/context/SocialSettingsContext';
import { getActiveNetworks } from '@/lib/config/socialLinks';
import SocialIcon from './SocialIcon';

/** Franja "Seguinos": las redes a la vista dentro de la página, sin flotar sobre los productos. */
export default function SocialBand() {
    const settings = useSocialSettings();
    const titleId = useId();
    const networks = getActiveNetworks(settings);
    if (networks.length === 0) return null;

    return (
        <section
            aria-labelledby={titleId}
            className="flex flex-wrap items-center justify-between gap-x-6 border-t border-white/[0.08] pt-4"
        >
            <h2 id={titleId} className="text-base font-black tracking-tight text-white">{settings.title}</h2>
            <ul className="flex flex-wrap gap-x-5">
                {networks.map(({ id, label, href }) => (
                    <li key={id}>
                        <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex min-h-11 items-center gap-2 text-sm font-bold text-white hover:text-neutral-300 transition-colors"
                        >
                            <SocialIcon network={id} />
                            {label}
                        </a>
                    </li>
                ))}
            </ul>
        </section>
    );
}
