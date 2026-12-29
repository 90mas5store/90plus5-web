import { CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';

export default function ReasonField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
    return (
        <Field label="Motivo" hint="Opcional. Queda en las notas del pedido.">
            {(id) => <input id={id} value={value} maxLength={180} onChange={(event) => onChange(event.target.value)} className={CONTROL} />}
        </Field>
    );
}
