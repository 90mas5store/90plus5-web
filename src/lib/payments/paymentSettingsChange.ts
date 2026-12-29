import { ADMIN_LOG, type AdminLogAction } from '@/lib/config/adminLog';

export type PaymentSettingType = 'bank' | 'method';
type Row = Record<string, unknown>;

/** Lo que afecta a dónde o cómo paga el cliente. El orden y el logo no se avisan. */
const FIELDS: Record<PaymentSettingType, Record<string, string>> = {
    bank: { banco: 'Banco', titular: 'Titular', numero: 'Número de cuenta', tipo: 'Tipo de cuenta', activo: 'Visible' },
    method: { name: 'Nombre', description: 'Descripción', type: 'Tipo', instructions: 'Instrucciones', active: 'Activo', is_coming_soon: 'Próximamente' },
};

const ACTIONS: Record<PaymentSettingType, Record<'created' | 'updated' | 'deleted', AdminLogAction>> = {
    bank: { created: ADMIN_LOG.bankCreated, updated: ADMIN_LOG.bankUpdated, deleted: ADMIN_LOG.bankDeleted },
    method: { created: ADMIN_LOG.methodCreated, updated: ADMIN_LOG.methodUpdated, deleted: ADMIN_LOG.methodDeleted },
};

/** Textos largos, que pueden incluir números de cuenta: el correo solo dice que cambiaron. */
const TEXT_FIELDS = new Set(['instructions', 'description']);

const show = (value: unknown) => {
    if (value === true) return 'sí';
    if (value === false) return 'no';
    return value === null || value === undefined || value === '' ? 'vacío' : String(value);
};

/** El correo no lleva el número completo: solo lo justo para reconocer la cuenta. */
const mask = (field: string, value: unknown) => {
    const text = show(value);
    return field === 'numero' && text !== 'vacío' ? `terminada en ${text.slice(-4)}` : text;
};

export interface PaymentSettingChange {
    action: AdminLogAction;
    /** Nombre del banco o del método. */
    subject: string;
    /** Con los valores completos, para poder revertir. */
    details: Record<string, string>;
    /** Resumen para el correo, sin números completos. */
    summary: string[];
}

/** Compara antes y después. Null si no cambió nada que importe. */
export function describePaymentSettingChange(type: PaymentSettingType, before: Row | null, after: Row | null): PaymentSettingChange | null {
    const row = { ...before, ...after };
    const nameField = type === 'bank' ? 'banco' : 'name';
    const subject = show(before?.[nameField] ?? row[nameField]);
    const kind = !before ? 'created' : !after ? 'deleted' : 'updated';

    const details: Record<string, string> = { [FIELDS[type][nameField]]: subject };
    const summary: string[] = [];
    for (const [field, label] of Object.entries(FIELDS[type])) {
        if (kind === 'updated') {
            if (!(field in after!) || show(before![field]) === show(after![field])) continue;
            details[label] = `${show(before![field])} → ${show(after![field])}`;
            summary.push(
                TEXT_FIELDS.has(field)
                    ? `**${label}:** cambió el texto`
                    : `**${label}:** ${mask(field, before![field])} → ${mask(field, after![field])}`
            );
        } else {
            details[label] = show(row[field]);
            if (!TEXT_FIELDS.has(field)) summary.push(`**${label}:** ${mask(field, row[field])}`);
        }
    }
    if (summary.length === 0) return null;
    return { action: ACTIONS[type][kind], subject, details, summary };
}
