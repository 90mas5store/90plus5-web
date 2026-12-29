export const ACCOUNTING_VIEWS = [
    { value: 'resumen', label: 'Resumen' },
    { value: 'cobros', label: 'Cobros' },
    { value: 'detalle', label: 'Detalle' },
] as const;

export type AccountingView = (typeof ACCOUNTING_VIEWS)[number]['value'];
