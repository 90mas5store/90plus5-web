import type { WithVariantCost } from '@/lib/catalog/variantCost';

type One<T> = T | T[] | null;

export interface PaymentRow {
    amount: number | null;
    method: string | null;
    notes: string | null;
    status: string;
    verified_at?: string | null;
}

export interface SaleItemRow {
    product_id?: string | null;
    quantity: number;
    unit_price: number | null;
    unit_cost?: number | null;
    item_label?: string | null;
    product_variants: WithVariantCost | null;
    products: One<{ name: string; image_url?: string | null; teams: One<{ name: string }> }>;
}

/** Pedido tal como llega de la base. */
export interface SaleRow {
    id: string;
    created_at: string;
    status: string;
    total_amount: number | null;
    subtotal: number | null;
    discount_amount: number | null;
    customer_name: string | null;
    sales_channel?: string | null;
    shipping_department?: string | null;
    order_items: SaleItemRow[];
    payments: PaymentRow[];
}

export interface SaleItem {
    productId: string | null;
    name: string;
    team: string | null;
    image: string | null;
    quantity: number;
    /** Lo que se cobró por el renglón, ya con su parte del descuento. */
    revenue: number;
    /** Null mientras nadie haya puesto el costo. */
    cost: number | null;
}

/** Pedido con sus cuentas hechas. */
export interface Sale {
    id: string;
    date: string;
    status: string;
    customer: string;
    channel: string;
    items: SaleItem[];
    /** Productos más envío, antes del descuento. */
    sold: number;
    shippingCharged: number;
    discount: number;
    total: number;
    shirtsCost: number;
    deliveryCost: number;
    /** Vendido en renglones sin costo: no se cuenta como ganancia. */
    uncosted: number;
    profit: number;
    collected: number;
    banks: string[];
}

export interface Totals {
    orders: number;
    sold: number;
    shippingCharged: number;
    discounts: number;
    shirtsCost: number;
    deliveryCost: number;
    uncosted: number;
    expenses: number;
    profit: number;
}

export interface Debt {
    orderId: string;
    customer: string;
    status: string;
    date: string;
    paid: number;
    owed: number;
}

export interface BankTotal {
    name: string;
    amount: number;
    payments: number;
}

export interface Expense {
    id: string;
    spent_on: string;
    category: string;
    amount: number;
    note: string | null;
}

export interface AccountingReport {
    totals: Totals;
    /** Null cuando antes no hubo movimiento: no hay contra qué comparar. */
    previousProfit: number | null;
    sales: Sale[];
    /** Pedidos del período sin anticipo confirmado: todavía no son ventas. */
    unconfirmed: { orders: number; total: number };
    /** Lo que se debe hoy, sin importar el período. */
    debts: Debt[];
    /** Dinero que entró en el período, por la fecha en que se verificó el pago. */
    banks: BankTotal[];
    expenses: Expense[];
    delivery: { charged: number; free: number };
}
