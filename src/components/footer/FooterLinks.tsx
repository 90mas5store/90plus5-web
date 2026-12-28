import Link from 'next/link';
import type { ReactNode } from 'react';
import type { FooterLink } from '@/lib/config/footer';

export const FOOTER_LINK =
    'inline-flex min-h-11 md:min-h-9 items-center text-left text-sm text-neutral-300 hover:text-white transition-colors';

/** Grupo de enlaces del pie. Se ve igual en móvil y PC. */
export default function FooterLinks({ title, links, children }: { title: string; links: FooterLink[]; children?: ReactNode }) {
    return (
        <nav aria-label={title}>
            <p className="mb-1 text-sm font-extrabold text-white">{title}</p>
            <ul>
                {links.map(({ label, href }) => (
                    <li key={href}>
                        <Link href={href} className={FOOTER_LINK}>{label}</Link>
                    </li>
                ))}
                {children}
            </ul>
        </nav>
    );
}
