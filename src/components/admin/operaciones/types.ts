import { ORDER_TABS } from '@/components/admin/nav/pageTabs';

export type OperacionesTab = (typeof ORDER_TABS)[number]['key'];

/** Lee `?tab=`. `fabrica` es el nombre anterior de Camisas: los enlaces guardados siguen sirviendo. */
export function parseOperacionesTab(raw: string | null | undefined): OperacionesTab {
    if (raw === 'fabrica') return 'camisas';
    return ORDER_TABS.find(({ key }) => key === raw)?.key ?? 'orders';
}
