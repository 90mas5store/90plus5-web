'use client';

import { useState } from 'react';
import { INPUT } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import { ADD_BUTTON, NOTICE } from '@/components/admin/ui/styles';
import { parseEmails } from '@/lib/communications/audience';
import type { CommunicationRecipientInput } from '@/lib/communications/types';

export default function ManualRecipients({ onAdd }: { onAdd: (recipients: CommunicationRecipientInput[]) => void }) {
    const [text, setText] = useState('');
    const [invalid, setInvalid] = useState<string[]>([]);

    const add = () => {
        const parsed = parseEmails(text);
        if (parsed.recipients.length > 0) onAdd(parsed.recipients);
        // Lo que está mal escrito se queda en el cuadro para corregirlo
        setText(parsed.invalid.join('\n'));
        setInvalid(parsed.invalid);
    };

    return (
        <div className="space-y-3">
            <Field label="Correos" hint="Uno por línea o separados por comas. Para saludarlos por su nombre: Juan Pérez <juan@correo.com>">
                {(id) => <textarea id={id} rows={4} value={text} onChange={(event) => setText(event.target.value)} autoCapitalize="none" spellCheck={false} className={`${INPUT} leading-relaxed`} />}
            </Field>
            {invalid.length > 0 && <p className={NOTICE}>No parecen correos: {invalid.join(', ')}</p>}
            <button type="button" onClick={add} disabled={!text.trim()} className={ADD_BUTTON}>
                Agregar
            </button>
        </div>
    );
}
