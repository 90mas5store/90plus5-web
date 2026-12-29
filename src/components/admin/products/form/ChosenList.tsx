'use client';

import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import PickerSheet, { type PickerItem } from '@/components/admin/ui/PickerSheet';
import { ADD_BUTTON, HINT, LABEL } from '@/components/admin/ui/styles';

interface ChosenListProps {
    title: string;
    pickerTitle: string;
    items: PickerItem[];
    selected: ReadonlySet<string>;
    emptyText: string;
    onToggle: (id: string) => void;
}

/** Muestra solo lo elegido; lo demás se busca al tocar «Agregar». */
export default function ChosenList({ title, pickerTitle, items, selected, emptyText, onToggle }: ChosenListProps) {
    const [open, setOpen] = useState(false);
    const chosen = items.filter((item) => selected.has(item.id));
    return (
        <div>
            <div className="flex items-center justify-between gap-3">
                <h3 className={LABEL}>{title}</h3>
                <button type="button" onClick={() => setOpen(true)} className={ADD_BUTTON}>
                    <Plus aria-hidden className="h-4 w-4" />
                    Agregar
                </button>
            </div>
            {chosen.length === 0 ? (
                <p className={`${HINT} mt-1`}>{emptyText}</p>
            ) : (
                <ul className="mt-1 divide-y divide-white/[0.06]">
                    {chosen.map((item) => (
                        <li key={item.id} className="flex min-h-12 items-center justify-between gap-3">
                            <span className="min-w-0">
                                <span className="block truncate text-sm text-white">{item.name}</span>
                                {item.detail && <span className="block truncate text-xs text-neutral-400">{item.detail}</span>}
                            </span>
                            <button
                                type="button"
                                onClick={() => onToggle(item.id)}
                                aria-label={`Quitar ${item.name}`}
                                className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-neutral-500 hover:text-white active:scale-95 transition-all"
                            >
                                <X aria-hidden className="h-4 w-4" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            {open && (
                <PickerSheet title={pickerTitle} items={items} selected={selected} multiple onPick={onToggle} onClose={() => setOpen(false)} />
            )}
        </div>
    );
}
