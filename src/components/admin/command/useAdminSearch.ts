'use client';

import { useEffect, useMemo, useState } from 'react';
import { Package, User, type LucideIcon } from 'lucide-react';
import type { AdminSearchCustomerResult, AdminSearchOrderResult, AdminSearchProductResult } from '@/app/api/admin/search/route';
import { ADMIN_ACTIONS, STAGE_ACTIONS, type AdminLink } from '@/components/admin/nav/adminNav';
import { formatLempiras } from '@/lib/accounting/report';
import { matchText } from '@/lib/admin/pagedList';
import { getStatusLabel } from '@/lib/config/orderStatus';
import { ADMIN_ROUTES, editProductPath, orderPath } from '@/lib/config/routes';
import { customerWhatsAppUrl, orderRef, orderWhatsAppUrl } from '@/lib/orders/customerWhatsApp';
import { formatDate } from '@/lib/utils';

export interface SearchHit {
    id: string;
    href: string;
    title: string;
    details: (string | null | undefined | false)[];
    icon: LucideIcon;
    image?: string | null;
    value?: string;
    /** Chat directo con el cliente. */
    chat?: string | null;
}

export interface HitGroup {
    title: string;
    hits: SearchHit[];
}

interface Found {
    orders: AdminSearchOrderResult[];
    products: AdminSearchProductResult[];
    customers: AdminSearchCustomerResult[];
}

const NOTHING: Found = { orders: [], products: [], customers: [] };
const WAIT_MS = 180;
export const MIN_LETTERS = 2;

const actionHit = (action: AdminLink & { detail?: string }): SearchHit => ({ id: action.href, href: action.href, title: action.label, details: [action.detail], icon: action.icon });

/** Sin escribir nada: lo que pide trabajo y lo más usado. */
const SHORTCUTS: SearchHit[] = [
    ...STAGE_ACTIONS.map(actionHit),
    ...ADMIN_ACTIONS.filter(({ href }) => [ADMIN_ROUTES.newProduct, ADMIN_ROUTES.shirts, ADMIN_ROUTES.accounting].includes(href as never)).map(actionHit),
];

const orderHit = (order: AdminSearchOrderResult): SearchHit => ({
    id: order.id,
    href: orderPath(order.id),
    title: order.customer_name,
    details: [getStatusLabel(order.status), `#${orderRef(order.id)}`, order.customer_city, formatDate(order.created_at, false)],
    icon: Package,
    value: formatLempiras(order.total_amount),
    chat: orderWhatsAppUrl(order),
});

const productHit = (product: AdminSearchProductResult): SearchHit => ({
    id: product.id,
    href: editProductPath(product.id),
    title: [product.team_name, product.name].filter(Boolean).join(' · '),
    details: [!product.active && 'Apagado', product.season],
    icon: Package,
    image: product.image_url,
    value: product.price > 0 ? formatLempiras(product.price) : 'Sin precio',
});

const customerHit = (customer: AdminSearchCustomerResult): SearchHit => ({
    id: customer.phone || customer.email || customer.name,
    href: `${ADMIN_ROUTES.orders}?${new URLSearchParams({ q: customer.phone || customer.name })}`,
    title: customer.name,
    details: ['Ver sus pedidos', customer.phone || customer.email, customer.city],
    icon: User,
    chat: customerWhatsAppUrl(customer),
});

/** Busca pantallas del panel al instante, y pedidos, productos y clientes en la base de datos. */
export function useAdminSearch(query: string) {
    const term = query.trim();
    const searching = term.length >= MIN_LETTERS;
    const [found, setFound] = useState(NOTHING);
    const [state, setState] = useState<'idle' | 'loading' | 'failed'>('idle');

    useEffect(() => {
        if (!searching) {
            setFound(NOTHING);
            setState('idle');
            return;
        }
        // Si se sigue escribiendo, la respuesta anterior ya no sirve
        const request = new AbortController();
        setState('loading');
        const timer = setTimeout(async () => {
            try {
                const response = await fetch(`/api/admin/search?${new URLSearchParams({ q: term })}`, { signal: request.signal });
                if (!response.ok) throw new Error(String(response.status));
                setFound({ ...NOTHING, ...(await response.json()) });
                setState('idle');
            } catch {
                if (request.signal.aborted) return;
                setFound(NOTHING);
                setState('failed');
            }
        }, WAIT_MS);
        return () => {
            clearTimeout(timer);
            request.abort();
        };
    }, [term, searching]);

    const groups = useMemo<HitGroup[]>(() => {
        if (!searching) return [{ title: 'A mano', hits: SHORTCUTS }];
        return [
            { title: 'Pedidos', hits: found.orders.map(orderHit) },
            { title: 'Productos', hits: found.products.map(productHit) },
            { title: 'Clientes', hits: found.customers.map(customerHit) },
            { title: 'Pantallas', hits: matchText([...ADMIN_ACTIONS], term, ({ label, detail, words }) => [label, detail, words]).map(actionHit) },
        ].filter(({ hits }) => hits.length > 0);
    }, [searching, term, found]);

    return { groups, searching, loading: state === 'loading', failed: state === 'failed' };
}
