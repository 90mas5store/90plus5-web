'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import CollectionTeamFilter from './CollectionTeamFilter';
import ProductCard from '@/components/ui/ProductCard';
import { getCollectionTeams, teamOf } from '@/lib/collections/teamFilter';
import { CATALOG_BASE_PATH } from '@/lib/seo/catalogRoutes';
import type { Product } from '@/lib/types';
import { buttonClass } from '@/lib/ui/button';

/** Prendas que se ven sin bajar: sus fotos se piden primero. */
const PRIORITY_CARDS = 2;

/** Las prendas de la colección, con la misma cuadrícula del catálogo. */
export default function CollectionGrid({ products }: { products: Product[] }) {
    const [team, setTeam] = useState<string | null>(null);
    const teams = useMemo(() => getCollectionTeams(products), [products]);
    const visible = team ? products.filter((product) => teamOf(product) === team) : products;

    if (products.length === 0) {
        return (
            <div className="py-16 text-center">
                <p className="text-sm text-neutral-300">Esta colección todavía no tiene prendas publicadas.</p>
                <Link href={CATALOG_BASE_PATH} className={buttonClass('primary', 'md', 'mt-5')}>
                    Ver el catálogo
                </Link>
            </div>
        );
    }

    return (
        <>
            {teams.length > 0 && (
                <div className="mb-5 sm:mb-6">
                    <CollectionTeamFilter teams={teams} selected={team} onSelect={setTeam} />
                </div>
            )}
            <div className="grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
                {visible.map((product, index) => (
                    <ProductCard key={product.id} item={product} priority={index < PRIORITY_CARDS} />
                ))}
            </div>
        </>
    );
}
