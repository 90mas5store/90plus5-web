/** Lo que se le puede prometer al cliente sobre pagos, según lo activo en el admin. */
export interface PublicPaymentInfo {
    /** Cobro con tarjeta disponible hoy (activo y no "Próximamente"). */
    cardEnabled: boolean;
    /** Bancos con cuenta activa, en el orden del admin. */
    banks: string[];
}

/** "BAC Credomatic y LAFISE" */
export function formatBankList(banks: string[]): string {
    return new Intl.ListFormat('es', { type: 'conjunction' }).format(banks);
}

/** Frase corta para los bloques de confianza. */
export function paymentPillarText({ cardEnabled, banks }: PublicPaymentInfo): string {
    const base = banks.length > 0
        ? `Transferencia a ${formatBankList(banks)}, o desde otro banco por ACH`
        : 'Transferencia bancaria';
    return cardEnabled ? `${base}. También con tarjeta.` : `${base}.`;
}

/** Cuando no hay cuentas activas o no se pudieron leer: nunca mostrar una cuenta de respaldo. */
export const NO_BANK_ACCOUNTS_MESSAGE =
    'Las cuentas no están disponibles en este momento. Escríbenos por WhatsApp y te las enviamos.';
