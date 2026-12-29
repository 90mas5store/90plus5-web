import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { CARD } from '@/components/admin/surfaces';

interface FormSectionProps {
    title: string;
    /** Lo que ya está elegido, para no tener que abrirla. */
    summary?: string;
    /** Arranca cerrada: para lo que casi nunca se toca. */
    collapsed?: boolean;
    children: ReactNode;
}

const TITLE = 'text-base font-black text-white tracking-tight';

export default function FormSection({ title, summary, collapsed = false, children }: FormSectionProps) {
    if (!collapsed) {
        return (
            <section className={CARD}>
                <h2 className={`${TITLE} mb-4`}>{title}</h2>
                {children}
            </section>
        );
    }
    return (
        <details className={`${CARD} group !py-0`}>
            <summary className="flex min-h-[4.25rem] cursor-pointer list-none items-center justify-between gap-3 outline-none focus-visible:ring-2 focus-visible:ring-white/40 [&::-webkit-details-marker]:hidden">
                <span className="min-w-0">
                    <h2 className={TITLE}>{title}</h2>
                    {summary && <span className="block truncate text-xs sm:text-sm text-neutral-400">{summary}</span>}
                </span>
                <ChevronDown
                    aria-hidden
                    className="h-4 w-4 shrink-0 text-neutral-400 transition-transform group-open:rotate-180 motion-reduce:transition-none"
                />
            </summary>
            <div className="border-t border-white/[0.06] py-4 sm:py-5">{children}</div>
        </details>
    );
}
