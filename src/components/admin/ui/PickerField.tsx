'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { INPUT } from '@/components/admin/surfaces';
import PickerSheet, { type PickerItem } from './PickerSheet';
import { FIELD_HEIGHT } from './styles';

interface PickerFieldProps {
    id: string;
    title: string;
    items: PickerItem[];
    value: string;
    /** Qué dice cuando no hay nada elegido; también es la opción para quitarlo. */
    emptyLabel: string;
    onChange: (id: string) => void;
    create?: { label: string; onClick: () => void };
}

const NONE = '';

/** Un solo valor de una lista larga: se ve como un campo y abre la lista con buscador. */
export default function PickerField({ id, title, items, value, emptyLabel, onChange, create }: PickerFieldProps) {
    const [open, setOpen] = useState(false);
    const current = items.find((item) => item.id === value);
    return (
        <>
            <button
                id={id}
                type="button"
                aria-haspopup="dialog"
                onClick={() => setOpen(true)}
                className={`${INPUT} ${FIELD_HEIGHT} !text-base sm:!text-sm flex items-center justify-between gap-2 text-left`}
            >
                <span className={`truncate ${current ? '' : 'text-neutral-400'}`}>{current?.name ?? emptyLabel}</span>
                <ChevronDown aria-hidden className="h-4 w-4 shrink-0 text-neutral-500" />
            </button>
            {open && (
                <PickerSheet
                    title={title}
                    items={[{ id: NONE, name: emptyLabel }, ...items]}
                    selected={new Set([value])}
                    onPick={(picked) => {
                        onChange(picked);
                        setOpen(false);
                    }}
                    onClose={() => setOpen(false)}
                    create={
                        create && {
                            label: create.label,
                            onClick: () => {
                                setOpen(false);
                                create.onClick();
                            },
                        }
                    }
                />
            )}
        </>
    );
}
