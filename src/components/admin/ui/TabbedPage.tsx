'use client';

import { Suspense, type ComponentType, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { useTabQuery } from '@/hooks/useTabQuery';
import { ListLoading } from './ListState';
import PageHeader from './PageHeader';
import PageTabs, { type PageTab } from './PageTabs';

export interface TabView<T extends string> extends PageTab<T> {
    view: ComponentType;
}

interface TabbedPageProps<T extends string> {
    icon: LucideIcon;
    title: string;
    description: string;
    /** La primera es la que abre. */
    tabs: readonly TabView<T>[];
    /** Botones del encabezado. */
    children?: ReactNode;
}

function Tabs<T extends string>({ title, tabs }: Pick<TabbedPageProps<T>, 'title' | 'tabs'>) {
    const [active, open] = useTabQuery(tabs.map(({ key }) => key));
    const View = tabs.find(({ key }) => key === active)?.view ?? tabs[0].view;

    return (
        <>
            <PageTabs label={title} tabs={tabs} active={active} onChange={open} />
            <div className="min-h-[500px]">
                <View />
            </div>
        </>
    );
}

/** Pantalla del admin con subpáginas: Catálogo, Escaparate y Configuración. */
export default function TabbedPage<T extends string>({ icon, title, description, tabs, children }: TabbedPageProps<T>) {
    return (
        <div className="space-y-4 sm:space-y-6">
            <PageHeader icon={icon} title={title} description={description}>
                {children}
            </PageHeader>
            <Suspense fallback={<ListLoading label={`Cargando ${title}`} />}>
                <Tabs title={title} tabs={tabs} />
            </Suspense>
        </div>
    );
}
