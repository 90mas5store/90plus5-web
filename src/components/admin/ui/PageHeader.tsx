import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { HEADER } from '@/components/admin/surfaces';

interface PageHeaderProps {
    icon: LucideIcon;
    title: string;
    description?: ReactNode;
    /** Acciones de la pantalla: la principal al final. */
    children?: ReactNode;
}

/** Encabezado de cada página del admin. Va uno solo por pantalla; las partes de adentro usan `SectionHeader`. */
export default function PageHeader({ icon: Icon, title, description, children }: PageHeaderProps) {
    return (
        <header className={HEADER}>
            <div className="flex min-w-0 items-center gap-3">
                <span className="shrink-0 rounded-xl border border-primary/20 bg-primary/10 p-2 text-primary">
                    <Icon aria-hidden className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                    <h1 className="text-xl font-black tracking-tight text-white sm:text-2xl md:text-3xl">{title}</h1>
                    {description && <p className="mt-0.5 text-xs text-neutral-400 sm:text-sm">{description}</p>}
                </div>
            </div>
            {children && <div className="flex flex-wrap gap-2 md:shrink-0 [&>*]:min-h-11 [&>*]:flex-1 [&>*]:whitespace-nowrap md:[&>*]:flex-none">{children}</div>}
        </header>
    );
}
