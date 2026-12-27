'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { INFO_ROUTES } from '@/lib/config/routes';

const LEGAL_LINKS = [
    { href: INFO_ROUTES.shipping, label: 'Envíos y cambios' },
    { href: INFO_ROUTES.terms, label: 'Términos' },
    { href: INFO_ROUTES.privacy, label: 'Privacidad' },
];

export default function LegalNav() {
    const pathname = usePathname();

    return (
        <div className="space-y-4 mb-6">
            <div className="flex items-center justify-between gap-2 text-xs">
                <Link
                    href={INFO_ROUTES.help}
                    className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-neutral-300 hover:text-white transition-colors"
                >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Ayuda</span>
                </Link>
            </div>

            <nav
                aria-label="Documentos legales"
                className="inline-flex flex-wrap items-center gap-1 bg-white/[0.04] p-1 rounded-xl sm:rounded-2xl border border-white/[0.06]"
            >
                {LEGAL_LINKS.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`text-xs px-3.5 py-2 rounded-lg sm:rounded-xl transition-all ${
                                isActive
                                    ? 'bg-white text-black font-extrabold shadow-xs'
                                    : 'text-neutral-300 hover:text-white hover:bg-white/5 font-semibold'
                            }`}
                        >
                            {item.label}
                        </Link>
                    );
                })}
            </nav>
        </div>
    );
}
