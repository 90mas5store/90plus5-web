/**
 * Tipos de cuentas y formas de pago. Los datos viven SOLO en el admin
 * (tablas bank_accounts y payment_methods): aquí no se guardan cuentas de respaldo,
 * porque una cuenta vieja haría que el cliente transfiera al lugar equivocado.
 */
export interface BankAccountRecord {
    id: string;
    slug: string;
    banco: string;
    titular: string;
    numero: string;
    tipo: string;
    logo?: string;
    activo: boolean;
    orden: number;
}

export interface PaymentMethodRecord {
    id: string;
    code: string;
    name: string;
    description: string;
    type: 'transferencia' | 'efectivo' | 'link_pago' | 'tarjeta' | 'otro' | 'paypal';
    active: boolean;
    is_coming_soon: boolean;
    sort_order: number;
    instructions?: string;
}

export type BankAccount = BankAccountRecord;
export type PaymentMethodConfig = PaymentMethodRecord;
