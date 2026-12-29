'use client';

import { useMemo, useState } from 'react';
import { Check, Shirt } from 'lucide-react';
import { PRIMARY } from '@/components/admin/surfaces';
import { COLLECTION_PRODUCT_FIELDS, toCollectionProduct, type CollectionProduct } from '@/lib/admin/collectionProducts';
import { matchText } from '@/lib/admin/pagedList';
import { useLoaded } from '@/hooks/useLoaded';
import { createClient } from '@/lib/supabase/client';
import { ListEmpty, ListLoading, LoadFailed } from './ListState';
import SearchInput from './SearchInput';
import Sheet from './Sheet';
import Thumb from './Thumb';

interface ProductPickerSheetProps {
    title: string;
    selected: CollectionProduct[];
    /** Cuántas caben. Sin tope si no se dice. */
    max?: number;
    onChange: (products: CollectionProduct[]) => void;
    onClose: () => void;
}

async function loadShirts(): Promise<CollectionProduct[]> {
    const { data, error } = await createClient().from('products').select(COLLECTION_PRODUCT_FIELDS).eq('active', true).order('name', { ascending: true });
    if (error) throw error;
    return data.map(toCollectionProduct);
}

/** Elegir varias camisas del catálogo buscando por equipo o nombre. Las elegidas salen primero. */
export default function ProductPickerSheet({ title, selected, max = Infinity, onChange, onClose }: ProductPickerSheetProps) {
    const { data: products, state, load } = useLoaded(loadShirts);
    const [chosen, setChosen] = useState(selected);
    const [query, setQuery] = useState('');
    const [initialIds] = useState(() => new Set(selected.map(({ id }) => id)));

    const rows = useMemo(() => {
        const listed = products ?? [];
        // Quedan arriba las que ya estaban elegidas al abrir, para que las filas no salten al tocarlas
        const sorted = [...listed.filter(({ id }) => initialIds.has(id)), ...listed.filter(({ id }) => !initialIds.has(id))];
        return matchText(sorted, query, ({ name, team_name }) => [team_name, name]);
    }, [products, query, initialIds]);
    const chosenIds = new Set(chosen.map(({ id }) => id));
    const isFull = chosen.length >= max;

    const toggle = (product: CollectionProduct) =>
        setChosen((prev) => (prev.some(({ id }) => id === product.id) ? prev.filter(({ id }) => id !== product.id) : [...prev, product]));

    return (
        <Sheet
            wide
            title={title}
            onClose={onClose}
            footer={
                <button
                    type="button"
                    onClick={() => {
                        onChange(chosen);
                        onClose();
                    }}
                    className={`${PRIMARY} min-h-11 w-full`}
                >
                    {chosen.length === 0 ? 'Listo, sin camisas' : `Listo · ${chosen.length} ${chosen.length === 1 ? 'camisa' : 'camisas'}`}
                </button>
            }
        >
            <SearchInput value={query} onChange={setQuery} placeholder="Buscar equipo o camisa" className="mx-5 mb-2 shrink-0" />
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5">
                {state === 'failed' && <LoadFailed onRetry={load} />}
                {state === 'loading' && <ListLoading label="Cargando las camisas" />}
                {products && rows.length === 0 && <ListEmpty title="No hay resultados">Probá con otro equipo.</ListEmpty>}
                <ul className="divide-y divide-white/[0.06]">
                    {rows.map((product) => {
                        const isChosen = chosenIds.has(product.id);
                        return (
                            <li key={product.id}>
                                <button
                                    type="button"
                                    aria-pressed={isChosen}
                                    disabled={!isChosen && isFull}
                                    onClick={() => toggle(product)}
                                    className="flex min-h-14 w-full items-center gap-3 py-2 text-left disabled:opacity-40"
                                >
                                    <Thumb image={product.image_url} fit="contain">
                                        <Shirt aria-hidden className="h-4 w-4" />
                                    </Thumb>
                                    <span className="min-w-0 flex-1">
                                        <span className={`block text-sm ${isChosen ? 'font-bold text-white' : 'text-neutral-200'}`}>{product.name}</span>
                                        {product.team_name && <span className="block text-xs text-neutral-400">{product.team_name}</span>}
                                    </span>
                                    <span
                                        aria-hidden
                                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${isChosen ? 'bg-white text-black' : 'border border-white/20'}`}
                                    >
                                        {isChosen && <Check className="h-3.5 w-3.5" />}
                                    </span>
                                </button>
                            </li>
                        );
                    })}
                </ul>
            </div>
        </Sheet>
    );
}
