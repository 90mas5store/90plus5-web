'use client';

import { useState } from 'react';
import { ArrowDown, ArrowUp, Shirt, X } from 'lucide-react';
import { CARD } from '@/components/admin/surfaces';
import IconButton from '@/components/admin/ui/IconButton';
import ListRow from '@/components/admin/ui/ListRow';
import { ListEmpty, ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import ProductPickerSheet from '@/components/admin/ui/ProductPickerSheet';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import { ADD_BUTTON } from '@/components/admin/ui/styles';
import type { BannerEditorState } from './useBannerEditor';

/** Las camisas de la colección, en el orden en que salen. */
export default function BannerProducts({ editor }: { editor: BannerEditorState }) {
    const { products, setProducts, hasFailed, loadProducts } = editor;
    const [isPicking, setIsPicking] = useState(false);

    const move = (index: number, step: -1 | 1) =>
        setProducts((prev) => {
            const next = [...prev];
            [next[index], next[index + step]] = [next[index + step], next[index]];
            return next;
        });

    return (
        <section className={CARD}>
            <SectionHeader title="Camisas" count={products?.length}>
                {products && (
                    <button type="button" onClick={() => setIsPicking(true)} className={ADD_BUTTON}>
                        Elegir
                    </button>
                )}
            </SectionHeader>
            {hasFailed && <LoadFailed onRetry={loadProducts} />}
            {!products && !hasFailed && <ListLoading label="Cargando las camisas" />}
            {products?.length === 0 && (
                <ListEmpty title="Sin camisas elegidas">En la portada se cuelgan solas las de la página a la que lleva la colección.</ListEmpty>
            )}
            {products && products.length > 0 && (
                <ul className="divide-y divide-white/[0.06]">
                    {products.map((product, index) => (
                        <ListRow
                            key={product.id}
                            title={product.name}
                            details={[product.team_name]}
                            image={product.image_url}
                            icon={<Shirt aria-hidden className="h-4 w-4" />}
                        >
                            <span className="-mr-2 flex">
                                <IconButton icon={ArrowUp} label={`Subir ${product.name}`} disabled={index === 0} onClick={() => move(index, -1)} />
                                <IconButton icon={ArrowDown} label={`Bajar ${product.name}`} disabled={index === products.length - 1} onClick={() => move(index, 1)} />
                                <IconButton icon={X} label={`Quitar ${product.name}`} danger onClick={() => setProducts(products.filter(({ id }) => id !== product.id))} />
                            </span>
                        </ListRow>
                    ))}
                </ul>
            )}
            {isPicking && products && (
                <ProductPickerSheet title="Camisas de la colección" selected={products} onChange={setProducts} onClose={() => setIsPicking(false)} />
            )}
        </section>
    );
}
