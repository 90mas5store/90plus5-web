import { CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import QuickPicks from '@/components/admin/ui/QuickPicks';
import Segmented from '@/components/admin/ui/Segmented';
import { LABEL } from '@/components/admin/ui/styles';
import { CASH_BANK_LABEL, QUICK_BANKS, QUICK_PAYMENT_METHODS, type QuickPaymentMethod } from '@/lib/config/paymentQuickPicks';

export interface PaymentSource {
    method: QuickPaymentMethod;
    bank: string;
    reference: string;
}

export const EMPTY_PAYMENT_SOURCE: PaymentSource = { method: 'Transferencia', bank: '', reference: '' };

export const isCash = ({ method }: PaymentSource) => method === 'Efectivo';
export const bankOf = (source: PaymentSource) => source.bank.trim() || (isCash(source) ? CASH_BANK_LABEL : '');

const METHODS = QUICK_PAYMENT_METHODS.map((method) => ({ value: method, label: method }));

interface PaymentFieldsProps {
    value: PaymentSource;
    onChange: (value: PaymentSource) => void;
    /** El banco y la referencia se pueden dejar vacíos. */
    optional?: boolean;
}

/** Por dónde entró el dinero: método, banco y número de comprobante. En efectivo no hace falta nada más. */
export default function PaymentFields({ value, onChange, optional = false }: PaymentFieldsProps) {
    const set = (change: Partial<PaymentSource>) => onChange({ ...value, ...change });
    return (
        <>
            <div className="space-y-1.5">
                <p className={LABEL}>Cómo pagó</p>
                <Segmented label="Cómo pagó" options={METHODS} value={value.method} onChange={(method) => set({ method, bank: method === 'Efectivo' ? '' : value.bank })} />
            </div>
            {!isCash(value) && (
                <>
                    <div className="space-y-1.5">
                        <Field label="Banco o billetera" hint={optional && 'Opcional.'}>
                            {(id) => <input id={id} value={value.bank} onChange={(event) => set({ bank: event.target.value })} placeholder="Escribilo o tocá uno" className={CONTROL} />}
                        </Field>
                        <QuickPicks
                            label="Bancos"
                            items={QUICK_BANKS.map((bank) => ({ label: bank, active: value.bank.toLowerCase() === bank.toLowerCase(), onPick: () => set({ bank }) }))}
                        />
                    </div>
                    <Field label="Número de comprobante" hint={optional && 'Opcional.'}>
                        {(id) => <input id={id} value={value.reference} onChange={(event) => set({ reference: event.target.value })} className={CONTROL} />}
                    </Field>
                </>
            )}
        </>
    );
}
