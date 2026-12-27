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
            className="bg-[#0a0c10]/80 border border-white/[0.08] rounded-2xl sm:rounded-3xl p-4 sm:p-6 relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent flex flex-wrap items-center gap-x-8 gap-y-3"
        >
            <div className="flex-[1_1_16rem]">
                <h2 id={titleId} className="text-base sm:text-lg font-black text-white tracking-tight">{settings.title}</h2>
                {settings.text && <p className="mt-0.5 text-xs sm:text-sm text-neutral-400">{settings.text}</p>}
            </div>
            <ul className="flex flex-[1_1_18rem] max-w-md divide-x divide-white/[0.07]">
                {networks.map(({ id, label, href }) => (
                    <li key={id} className="flex-1 px-1">
                        <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex flex-col items-center gap-2 rounded-xl px-2 py-3 text-xs font-bold text-white hover:bg-white/[0.06] transition-colors"
                        >
                            <span className="flex h-[22px] items-center"><SocialIcon network={id} /></span>
                            {label}
                        </a>
                    </li>
                ))}
            </ul>
        </section>
    );
}
