import type { BankAccountRecord, PaymentMethodRecord } from '@/lib/config/banks';

export type { BankAccountRecord, PaymentMethodRecord };

export const BANK_LOGOS = [
    { label: 'BAC Credomatic', value: '/banks/bac.svg?v=2' },
    { label: 'Banco Atlántida', value: '/banks/atlantida.svg?v=2' },
    { label: 'Ficohsa', value: '/banks/ficohsa.svg' },
    { label: 'Banrural', value: '/banks/banrural.svg' },
    { label: 'Davivienda', value: '/banks/davivienda.svg' },
    { label: 'Occidente', value: '/banks/occidente.svg' },
    { label: 'Otro banco', value: '/banks/bank-generic.svg' },
];

export const METHOD_TYPES: { value: PaymentMethodRecord['type']; label: string }[] = [
    { value: 'transferencia', label: 'Transferencia bancaria' },
    { value: 'link_pago', label: 'Enlace de pago por WhatsApp' },
    { value: 'efectivo', label: 'Efectivo al entregar' },
    { value: 'tarjeta', label: 'Tarjeta de crédito o débito' },
    { value: 'otro', label: 'Otra' },
];

/** Si el cobro con tarjeta está listo en el servidor. */
export interface CardGateway {
    configured: boolean;
    enabledByEnv: boolean;
    env: 'sandbox' | 'production';
}
