'use client';

import { useMemo, useState } from 'react';
import { Check, Plus, Search } from 'lucide-react';
import { INPUT, PRIMARY } from '@/components/admin/surfaces';
import Sheet from './Sheet';
import { ADD_BUTTON } from './styles';

export interface PickerItem {
    id: string;
    name: string;
    detail?: string;
}

interface PickerSheetProps {
    title: string;
    items: PickerItem[];
    selected: ReadonlySet<string>;
    /** Con varias opciones se queda abierta hasta tocar «Listo». */
    multiple?: boolean;
    onPick: (id: string) => void;
    onClose: () => void;
    create?: { label: string; onClick: () => void };
}

const SEARCH_FROM = 8;
const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** Lista con buscador para elegir equipo, marca, ligas o parches. */
export default function PickerSheet({ title, items, selected, multiple = false, onPick, onClose, create }: PickerSheetProps) {
    const [query, setQuery] = useState('');
    const matches = useMemo(() => {
        const words = plain(query).split(/\s+/).filter(Boolean);
        return items.filter((item) => {
            const text = plain(`${item.name} ${item.detail ?? ''}`);
            return words.every((word) => text.includes(word));
        });
    }, [items, query]);

    const footer = (create || multiple) && (
        <div className="flex gap-2">
            {create && (
                <button type="button" onClick={create.onClick} className={`${ADD_BUTTON} flex-1`}>
                    <Plus className="h-4 w-4" />
                    {create.label}
                </button>
            )}
            {multiple && (
                <button type="button" onClick={onClose} className={`${PRIMARY} min-h-11 flex-1`}>
                    Listo
                </button>
            )}
        </div>
    );

    return (
        <Sheet title={title} onClose={onClose} footer={footer}>
            {items.length > SEARCH_FROM && (
                <div className="relative mx-5 mb-2 shrink-0">
                    <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
                    <input
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Buscar"
                        aria-label={`Buscar en ${title}`}
                        className={`${INPUT} min-h-11 !pl-10 !text-base sm:!text-sm`}
                    />
                </div>
            )}
            <ul className="min-h-0 flex-1 divide-y divide-white/[0.06] overflow-y-auto overscroll-contain px-5">
                {matches.map((item) => {
                    const isSelected = selected.has(item.id);
                    return (
                        <li key={item.id}>
                            <button
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() => onPick(item.id)}
                                className="flex min-h-12 w-full items-center justify-between gap-3 py-2 text-left"
                            >
                                <span className="min-w-0">
                                    <span className={`block truncate text-sm ${isSelected ? 'font-bold text-white' : 'text-neutral-200'}`}>{item.name}</span>
                                    {item.detail && <span className="block truncate text-xs text-neutral-400">{item.detail}</span>}
                                </span>
                                {isSelected && <Check aria-hidden className="h-4 w-4 shrink-0 text-white" />}
                            </button>
                        </li>
                    );
                })}
                {matches.length === 0 && <li className="py-6 text-center text-sm text-neutral-400">No hay resultados para «{query}»</li>}
            </ul>
        </Sheet>
    );
}
