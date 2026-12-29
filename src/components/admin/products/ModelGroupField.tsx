import { useId } from 'react';
import { INPUT } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import { FIELD_HEIGHT, TEXT_BUTTON } from '@/components/admin/ui/styles';
import { sanitizeSlugPart } from '@/lib/utils/slug';

interface ModelGroupFieldProps {
    value: string;
    /** Marca y nombre del producto: de ahí sale el modelo sugerido. */
    suggestFrom: string;
    existing: string[];
    onChange: (modelGroup: string) => void;
}

/** Los productos con el mismo modelo se muestran juntos, como colores de una misma zapatilla. */
export default function ModelGroupField({ value, suggestFrom, existing, onChange }: ModelGroupFieldProps) {
    const listId = useId();
    const suggestion = value ? '' : sanitizeSlugPart(suggestFrom);
    return (
        <Field
            label="Modelo"
            hint={
                suggestion ? (
                    <button type="button" onClick={() => onChange(suggestion)} className={`${TEXT_BUTTON} break-all text-left`}>
                        Usar «{suggestion}»
                    </button>
                ) : (
                    'Poné el mismo en cada color, para que el cliente cambie de uno a otro.'
                )
            }
        >
            {(id) => (
                <>
                    <input
                        id={id}
                        type="text"
                        list={listId}
                        autoCapitalize="none"
                        value={value}
                        onChange={(event) => onChange(event.target.value.toLowerCase().replace(/\s+/g, '-'))}
                        onBlur={() => onChange(sanitizeSlugPart(value))}
                        placeholder="Ej. samba-og"
                        className={`${INPUT} ${FIELD_HEIGHT} !text-base sm:!text-sm`}
                    />
                    <datalist id={listId}>
                        {existing.map((group) => (
                            <option key={group} value={group} />
                        ))}
                    </datalist>
                </>
            )}
        </Field>
    );
}
