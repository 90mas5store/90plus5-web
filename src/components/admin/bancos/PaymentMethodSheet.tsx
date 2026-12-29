import { Trash2 } from 'lucide-react';
import { CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import FormSheet from '@/components/admin/ui/FormSheet';
import IconButton from '@/components/admin/ui/IconButton';
import Switch from '@/components/admin/ui/Switch';
import { METHOD_TYPES, type PaymentMethodRecord } from './types';

interface PaymentMethodSheetProps {
    method: PaymentMethodRecord;
    saving: boolean;
    onChange: (change: Partial<PaymentMethodRecord>) => void;
    onSave: () => void;
    onDelete: () => void;
    onClose: () => void;
}

export default function PaymentMethodSheet({ method, saving, onChange, onSave, onDelete, onClose }: PaymentMethodSheetProps) {
    return (
        <FormSheet
            title={method.id ? 'Editar forma de pago' : 'Nueva forma de pago'}
            submitLabel="Guardar"
            saving={saving}
            disabled={!method.name.trim()}
            onSubmit={onSave}
            onClose={onClose}
            secondary={method.id && <IconButton danger icon={Trash2} label="Borrar forma de pago" onClick={onDelete} />}
        >
            <Field label="Nombre">
                {(id) => <input id={id} value={method.name} onChange={(event) => onChange({ name: event.target.value })} placeholder="Ej. Tarjeta de crédito o débito" className={CONTROL} />}
            </Field>
            <Field label="Tipo" hint="Define qué pasa cuando el cliente la elige.">
                {(id) => (
                    <select id={id} value={method.type} onChange={(event) => onChange({ type: event.target.value as PaymentMethodRecord['type'] })} className={CONTROL}>
                        {METHOD_TYPES.map(({ value, label }) => (
                            <option key={value} value={value}>
                                {label}
                            </option>
                        ))}
                    </select>
                )}
            </Field>
            <Field label="Instrucciones" hint="{anticipo}, {saldo} y {plazo} se llenan solos con las reglas del pedido.">
                {(id) => <textarea id={id} rows={3} value={method.description} onChange={(event) => onChange({ description: event.target.value })} className={CONTROL} />}
            </Field>
            <div className="divide-y divide-white/[0.06]">
                <Switch label="Se ve en la tienda" checked={method.active} onChange={(active) => onChange({ active })} />
                <Switch label="Próximamente" hint="Se ve, pero todavía no se puede elegir." checked={method.is_coming_soon} onChange={(is_coming_soon) => onChange({ is_coming_soon })} />
            </div>
        </FormSheet>
    );
}
