'use client';

import { useState } from 'react';
import type { QuickSaleCatalogProduct } from '@/app/admin/quick-sale-actions';
import ListRow from '@/components/admin/ui/ListRow';
import SearchInput from '@/components/admin/ui/SearchInput';
import { ADD_BUTTON, HINT, NOTICE } from '@/components/admin/ui/styles';
import { formatLempiras } from '@/lib/accounting/report';
import { catalogName } from './catalogName';
import QuickSaleProductPicker from './QuickSaleProductPicker';
import type { QuickSaleDraftItem } from './types';
import { useCatalogSearch } from './useCatalogSearch';

/** Busca en el catálogo; lo que no está se agrega con el nombre que se escribió. */
export default function QuickSaleItemAdder({ onAdd }: { onAdd: (item: QuickSaleDraftItem) => void }) {
    const [query, setQuery] = useState('');
    const [picked, setPicked] = useState<QuickSaleCatalogProduct | null>(null);
    const { results, state } = useCatalogSearch(query);
    const text = query.trim();

    const add = (item: Omit<QuickSaleDraftItem, 'uid' | 'quantity'>) => {
        onAdd({ ...item, uid: crypto.randomUUID(), quantity: 1 });
        setPicked(null);
        setQuery('');
    };

    if (picked) return <QuickSaleProductPicker product={picked} onAdd={add} onBack={() => setPicked(null)} />;

    return (
        <div className="space-y-2">
            <SearchInput value={query} onChange={setQuery} placeholder="Buscar camisa para agregar" />
            {state === 'loading' && <p className={HINT}>Buscando…</p>}
            {state === 'failed' && <p className={NOTICE}>No se pudo buscar. Revisá tu conexión y escribí de nuevo.</p>}
            {results.length > 0 && (
                <ul className="divide-y divide-white/[0.06]">
                    {results.map((product) => {
                        const price = product.variants[0]?.price ?? 0;
                        return (
                            <ListRow
                                key={product.id}
                                title={catalogName(product)}
                                image={product.imageUrl}
                                details={[product.variants.map(({ version }) => version).join(' y ') || 'Sin versiones']}
                                value={price > 0 && formatLempiras(price)}
                                onOpen={() => setPicked(product)}
                            />
                        );
                    })}
                </ul>
            )}
            {state === 'ready' && text.length > 1 && (
                <button
                    type="button"
                    onClick={() => add({ productId: null, variantId: null, sizeId: null, label: text, unitPrice: 0, unitCost: null })}
                    className={`${ADD_BUTTON} w-full`}
                >
                    <span className="min-w-0 truncate">Agregar «{text}» fuera del catálogo</span>
                </button>
            )}
        </div>
    );
}
