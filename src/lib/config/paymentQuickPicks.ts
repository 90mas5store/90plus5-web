/**
 * Atajos de método de pago y bancos para formularios de cobro en el admin
 * (registro de abonos y venta rápida). Única fuente.
 */
export const QUICK_PAYMENT_METHODS = ['Transferencia', 'Efectivo', 'Tarjeta'] as const;

export type QuickPaymentMethod = (typeof QUICK_PAYMENT_METHODS)[number];

export const QUICK_BANKS = ['BAC', 'Ficohsa', 'Atlántida', 'Occidente', 'Banpaís', 'Tengo'] as const;

export const CASH_BANK_LABEL = 'Efectivo en caja';
