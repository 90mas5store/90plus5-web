import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/lib/config/site';
import LegalNav from '@/components/legal/LegalNav';

export const metadata: Metadata = {
    title: { default: 'Legal', template: `%s | ${SITE_CONFIG.name}` },
    description: 'Términos, condiciones y políticas de 90+5 Store Honduras.',
};

export default function LegalLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div
            style={{ paddingTop: 'calc(var(--header-height, 4.5rem) + 1.5rem)' }}
            className="min-h-dvh bg-[#07080a] text-white pb-20 px-4 sm:px-6 md:px-8 font-satoshi relative overflow-hidden"
        >
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[560px] h-[320px] bg-primary/[0.04] blur-[140px] -z-10 pointer-events-none" />

            <div className="max-w-3xl mx-auto relative">
                <LegalNav />

                <div
                    className="
                        bg-[#0a0c10]/85 backdrop-blur-xl border border-white/[0.08]
                        rounded-2xl sm:rounded-3xl p-6 sm:p-10 md:p-12
                        relative overflow-hidden
                        before:absolute before:inset-x-0 before:top-0 before:h-px
                        before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent
                        [&_h1]:text-2xl sm:[&_h1]:text-3xl md:[&_h1]:text-4xl [&_h1]:font-black [&_h1]:tracking-tight [&_h1]:text-white [&_h1]:mb-2
                        [&_h2]:text-base sm:[&_h2]:text-lg [&_h2]:font-extrabold [&_h2]:text-white [&_h2]:tracking-tight [&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:pt-6 [&_h2]:border-t [&_h2]:border-white/[0.06]
                        [&_p]:text-sm sm:[&_p]:text-[15px] [&_p]:text-neutral-300 [&_p]:leading-relaxed [&_p]:mb-3.5
                        [&_ul]:my-3.5 [&_ul]:pl-5 [&_ul]:space-y-2.5 [&_ul]:list-disc [&_ul]:marker:text-primary/80
                        [&_li]:text-sm sm:[&_li]:text-[15px] [&_li]:text-neutral-300 [&_li]:leading-relaxed [&_li]:pl-1
                        [&_section_ol]:my-3.5 [&_section_ol]:pl-5 [&_section_ol]:space-y-2.5 [&_section_ol]:list-decimal [&_section_ol]:marker:text-white [&_section_ol]:marker:font-bold
                        [&_strong]:text-white [&_strong]:font-bold
                        [&_a:not(.no-underline)]:text-white [&_a:not(.no-underline)]:underline [&_a]:decoration-white/30 [&_a]:underline-offset-4 hover:[&_a]:decoration-white
                    "
                >
                    {children}
                </div>
            </div>
        </div>
    );
}
