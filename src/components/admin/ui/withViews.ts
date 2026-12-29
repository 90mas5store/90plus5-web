import type { ComponentType } from 'react';
import type { PageTab } from './PageTabs';
import type { TabView } from './TabbedPage';

/** Une las pestañas (nombre e ícono) con lo que muestra cada una. Si falta una, no compila. */
export const withViews = <T extends string>(tabs: readonly PageTab<T>[], views: Record<T, ComponentType>): readonly TabView<T>[] =>
    tabs.map(({ key, label, icon }) => ({ key, label, icon, view: views[key] }));
