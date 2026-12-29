'use client';

import { useState } from 'react';
import { CONTROL, INPUT } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import FormSheet from '@/components/admin/ui/FormSheet';
import { TEXT_BUTTON } from '@/components/admin/ui/styles';
import Switch from '@/components/admin/ui/Switch';
import { parseWords, type WordRule, type WordRuleKind } from './wordRules';

const COPY: Record<WordRuleKind, { title: string; target: string; targetHint: string; words: string; placeholder: string }> = {
    aliases: {
        title: 'Apodos de un equipo',
        target: 'Equipo',
        targetHint: 'Como está escrito en Equipos.',
        words: 'Apodos',
        placeholder: 'merengues, blancos',
    },
    synonyms: {
        title: 'Palabras parecidas',
        target: 'Palabra del catálogo',
        targetHint: 'Como aparece en los productos, por ejemplo «femenina».',
        words: 'Lo que escribe el cliente',
        placeholder: 'dama, mujer, chica',
    },
};

interface WordRuleSheetProps {
    kind: WordRuleKind;
    /** Sin regla es una nueva. */
    rule: WordRule | null;
    teamNames: string[];
    saving: boolean;
    onSave: (rule: WordRule) => void;
    onDelete: (id: string) => void;
    onClose: () => void;
}

export default function WordRuleSheet({ kind, rule, teamNames, saving, onSave, onDelete, onClose }: WordRuleSheetProps) {
    const copy = COPY[kind];
    const [target, setTarget] = useState(rule?.target ?? '');
    const [words, setWords] = useState(rule?.words.join(', ') ?? '');
    const [active, setActive] = useState(rule?.active ?? true);
    const parsed = parseWords(words);

    return (
        <FormSheet
            title={copy.title}
            submitLabel="Guardar"
            saving={saving}
            disabled={target.trim().length < 2 || parsed.length === 0}
            onSubmit={() => onSave({ id: rule?.id ?? crypto.randomUUID(), target: target.trim(), words: parsed, active })}
            onClose={onClose}
            secondary={
                rule && (
                    <button type="button" onClick={() => onDelete(rule.id)} disabled={saving} className={`${TEXT_BUTTON} px-3`}>
                        Borrar
                    </button>
                )
            }
        >
            <Field label={copy.target} hint={copy.targetHint}>
                {(id) => (
                    <>
                        <input id={id} type="text" list={kind === 'aliases' ? `${id}-teams` : undefined} value={target} onChange={(event) => setTarget(event.target.value)} className={CONTROL} />
                        {kind === 'aliases' && (
                            <datalist id={`${id}-teams`}>
                                {teamNames.map((name) => (
                                    <option key={name} value={name} />
                                ))}
                            </datalist>
                        )}
                    </>
                )}
            </Field>
            <Field label={copy.words} hint="Separadas por coma, de 2 letras o más. Las tildes y los errores de escritura se resuelven solos.">
                {(id) => <textarea id={id} rows={3} value={words} onChange={(event) => setWords(event.target.value)} placeholder={copy.placeholder} className={INPUT} />}
            </Field>
            <Switch label="Activo" checked={active} onChange={setActive} />
        </FormSheet>
    );
}
