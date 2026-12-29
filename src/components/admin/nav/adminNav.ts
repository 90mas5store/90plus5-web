import {
    CheckCircle2,
    CreditCard,
    DollarSign,
    Factory,
    HandCoins,
    Layers,
    LayoutDashboard,
    LayoutTemplate,
    Mail,
    Package,
    Plus,
    Settings,
    Shirt,
    Tag,
    Truck,
    type LucideIcon,
} from 'lucide-react';
import { ORDER_STAGES, stageHref, type OrderStageId } from '@/lib/config/orderStatus';
import { ADMIN_ROUTES } from '@/lib/config/routes';
import { CATALOG_TABS, DISCOUNT_TABS, ORDER_TABS, PAYMENT_TABS, SETTINGS_TABS, STOREFRONT_TABS } from './pageTabs';

export interface AdminLink {
    label: string;
    href: string;
    icon: LucideIcon;
    /** Otras palabras con las que se puede buscar. */
    words?: string;
}

export interface AdminPage extends AdminLink {
    /** Nombre corto para la barra de abajo del celular. */
    short?: string;
    tabs?: readonly { key: string; label: string; icon: LucideIcon; words?: string }[];
}

export interface AdminSection {
    title: string;
    pages: readonly AdminPage[];
}

const HOME: AdminPage = { label: 'Inicio', href: ADMIN_ROUTES.home, icon: LayoutDashboard };
const ORDERS: AdminPage = { label: 'Pedidos y camisas', short: 'Pedidos', href: ADMIN_ROUTES.orders, icon: Package, tabs: ORDER_TABS };
const PRODUCTS: AdminPage = { label: 'Productos', href: ADMIN_ROUTES.products, icon: Shirt, words: 'camisetas jersey precios' };
const STOREFRONT: AdminPage = { label: 'Escaparate', href: ADMIN_ROUTES.storefront, icon: LayoutTemplate, tabs: STOREFRONT_TABS };

/** Todas las pantallas del panel. Única lista para el menú lateral, el menú del celular y el buscador. */
export const ADMIN_SECTIONS: readonly AdminSection[] = [
    { title: 'Ventas', pages: [HOME, ORDERS] },
    {
        title: 'Tienda',
        pages: [PRODUCTS, { label: 'Catálogo', href: ADMIN_ROUTES.catalog, icon: Layers, tabs: CATALOG_TABS }, STOREFRONT],
    },
    {
        title: 'Dinero y clientes',
        pages: [
            { label: 'Contabilidad', href: ADMIN_ROUTES.accounting, icon: DollarSign, words: 'ganancia utilidad margen costo ingresos gastos' },
            { label: 'Cuentas y pagos', href: ADMIN_ROUTES.payments, icon: CreditCard, tabs: PAYMENT_TABS },
            { label: 'Descuentos', href: ADMIN_ROUTES.discounts, icon: Tag, tabs: DISCOUNT_TABS },
            { label: 'Comunicaciones', href: ADMIN_ROUTES.communications, icon: Mail, words: 'correo email difusion comunicado campaña avisos masivo' },
        ],
    },
    { title: 'Sistema', pages: [{ label: 'Configuración', href: ADMIN_ROUTES.settings, icon: Settings, tabs: SETTINGS_TABS }] },
];

export const ADMIN_PAGES = ADMIN_SECTIONS.flatMap(({ pages }) => pages);

/** Las que van siempre a mano en el celular. */
export const BOTTOM_PAGES: readonly AdminPage[] = [HOME, ORDERS, PRODUCTS, STOREFRONT];

/** La pestaña que abre la pantalla no necesita ir en la dirección. */
export const tabHref = (page: AdminPage, key: string) => (page.tabs?.[0].key === key ? page.href : `${page.href}?${new URLSearchParams({ tab: key })}`);

export const isPageActive = (page: AdminPage, pathname: string) =>
    page.href === ADMIN_ROUTES.home || page.href === ADMIN_ROUTES.settings
        ? pathname === page.href
        : pathname === page.href || pathname.startsWith(`${page.href}/`);

const STAGE_LINKS: readonly { id: OrderStageId; icon: LucideIcon; words: string }[] = [
    { id: 'verificar', icon: CheckCircle2, words: 'comprobante transferencia banco anticipo pago' },
    { id: 'fabrica', icon: Factory, words: 'proveedor encargar china' },
    { id: 'camino', icon: Truck, words: 'transito aduana viaje' },
    { id: 'entregar', icon: HandCoins, words: 'saldo cobrar restante listo' },
];

/** Etapas que piden trabajo, con su enlace. */
export const STAGE_ACTIONS = STAGE_LINKS.map(({ id, ...link }) => ({
    ...link,
    id,
    label: ORDER_STAGES.find((stage) => stage.id === id)!.label,
    href: stageHref(id),
}));

/** Lo que encuentra el buscador del panel además de pedidos, productos y clientes. */
export const ADMIN_ACTIONS: readonly (AdminLink & { detail: string })[] = [
    { label: 'Nuevo producto', detail: 'Productos', href: ADMIN_ROUTES.newProduct, icon: Plus, words: 'crear agregar camiseta jersey' },
    ...STAGE_ACTIONS.map((stage) => ({ ...stage, detail: 'Pedidos' })),
    ...ADMIN_PAGES.flatMap((page): (AdminLink & { detail: string })[] =>
        page.tabs
            ? page.tabs.map(({ key, label, icon, words }) => ({ label, icon, words, detail: page.label, href: tabHref(page, key) }))
            : [{ ...page, detail: 'Pantalla' }],
    ),
];
