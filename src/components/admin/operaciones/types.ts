import type { OrderMobileData } from '@/components/admin/orders/OrderMobileCard';

export type OperacionesTab = 'orders' | 'camisas' | 'clientes' | 'analiticas';

const TABS: readonly string[] = ['orders', 'camisas', 'clientes', 'analiticas'] satisfies OperacionesTab[];

/** Lee `?tab=`. `fabrica` es el nombre anterior de Camisas: los enlaces guardados siguen sirviendo. */
export function parseOperacionesTab(raw: string | null | undefined): OperacionesTab {
    if (raw === 'fabrica') return 'camisas';
    return raw && TABS.includes(raw) ? (raw as OperacionesTab) : 'orders';
}

export interface OperacionesTabItem {
    id: OperacionesTab;
    label: string;
}

export interface OrderRow extends OrderMobileData {
    payment_method?: string | null;
}

