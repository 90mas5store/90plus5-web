import type { ReactNode } from 'react';

interface SectionHeaderProps {
    title: string;
    /** Dato corto junto al título, por ejemplo cuántos hay. */
    count?: ReactNode;
    description?: ReactNode;
    /** Acción de esta parte. */
    children?: ReactNode;
}

/** Título de una parte de la pantalla, siempre dentro de su tarjeta. */
export default function SectionHeader({ title, count, description, children }: SectionHeaderProps) {
    return (
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-white/[0.06] pb-3.5">
            <div className="min-w-0">
                <h2 className="text-base font-black tracking-tight text-white sm:text-lg">
                    {title}
                    {count != null && <span className="font-semibold text-neutral-400"> · {count}</span>}
                </h2>
                {description && <p className="mt-0.5 text-xs leading-relaxed text-neutral-400 sm:text-sm">{description}</p>}
            </div>
            {children && <div className="flex shrink-0 items-center gap-2">{children}</div>}
        </div>
    );
}
