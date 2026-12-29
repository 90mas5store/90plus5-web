'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { CONTROL } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import PickerSheet, { type PickerItem } from '@/components/admin/ui/PickerSheet';

interface ScopeFieldProps {
    label: string;
    /** Qué dice cuando no se limita: «Todas» o «Todos». */
    allLabel: string;
    items: PickerItem[];
    value: string[];
    onChange: (ids: string[]) => void;
}

/** Limita el cupón a algunas ligas, equipos o categorías. */
export default function ScopeField({ label, allLabel, items, value, onChange }: ScopeFieldProps) {
    const [open, setOpen] = useState(false);
    const names = items.filter(({ id }) => value.includes(id)).map(({ name }) => name);
    return (
        <Field label={label}>
            {(id) => (
                <>
                    <button id={id} type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className={`${CONTROL} flex items-center justify-between gap-2 text-left`}>
                        <span className={`min-w-0 truncate ${names.length ? '' : 'text-neutral-400'}`}>{names.length ? names.join(', ') : allLabel}</span>
                        <ChevronDown aria-hidden className="h-4 w-4 shrink-0 text-neutral-500" />
                    </button>
                    {open && (
                        <PickerSheet
                            multiple
                            title={label}
                            items={items}
                            selected={new Set(value)}
                            onPick={(picked) => onChange(value.includes(picked) ? value.filter((item) => item !== picked) : [...value, picked])}
                            onClose={() => setOpen(false)}
                        />
                    )}
                </>
            )}
        </Field>
    );
}
