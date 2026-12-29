'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Plus, Shirt } from 'lucide-react';
import { CARD, PRIMARY } from '@/components/admin/surfaces';
import { ListEmpty, ListLoading, LoadFailed } from '@/components/admin/ui/ListState';
import PageHeader from '@/components/admin/ui/PageHeader';
import Pager from '@/components/admin/ui/Pager';
import SectionHeader from '@/components/admin/ui/SectionHeader';
import { useAdminRole } from '@/hooks/useAdminRole';
import { pageOf } from '@/lib/admin/pagedList';
import { ADMIN_SCROLL_ID } from '@/lib/config/adminLayout';
import { ADMIN_ROUTES } from '@/lib/config/routes';
import { filterCatalog } from '@/lib/products/editor/catalogList';
import { saveProductQueue } from '@/lib/products/editor/productQueue';
import { useCatalogView } from '../hooks/useCatalogView';
import ProductActionsSheet from './ProductActionsSheet';
import ProductFilters from './ProductFilters';
import ProductGrid from './ProductGrid';
import ProductRows from './ProductRows';
import { useProductActions } from './useProductActions';
import { useProductList } from './useProductList';

/** Llena filas completas con 2, 3, 4 y 6 columnas. */
const PAGE_SIZE = 24;

export default function ProductsScreen() {
    const { data, failed, load, patch } = useProductList();
    const { view, updateView } = useCatalogView(data !== null);
    const { isSuperAdmin } = useAdminRole();
    const actions = useProductActions({ patch, reload: () => void load() });
    const [openId, setOpenId] = useState<string | null>(null);

    const products = data?.products;
    const filtered = useMemo(() => filterCatalog(products ?? [], view), [products, view]);
    const seasons = useMemo(() => Array.from(new Set((products ?? []).map(({ season }) => season).filter(Boolean))).sort(), [products]);
    const { rows, page, totalPages } = pageOf(filtered, view.page, PAGE_SIZE);
    const open = products?.find(({ id }) => id === openId);
    const Items = view.mode === 'grid' ? ProductGrid : ProductRows;

    // «Anterior» y «siguiente» en el producto siguen este mismo orden
    useEffect(() => {
        if (products) saveProductQueue(filtered.map(({ id }) => id));
    }, [products, filtered]);

    const goTo = (next: number) => {
        updateView({ page: next });
        document.getElementById(ADMIN_SCROLL_ID)?.scrollTo({ top: 0 });
    };

    return (
        <div className="mx-auto max-w-7xl space-y-4 sm:space-y-6">
            <PageHeader icon={Shirt} title="Productos" description="Precios, versiones, tallas y fotos de cada camisa.">
                <Link href={ADMIN_ROUTES.newProduct} className={PRIMARY}>
                    <Plus aria-hidden className="h-4 w-4" />
                    Nuevo producto
                </Link>
            </PageHeader>
            <section className={CARD}>
                <SectionHeader title="Catálogo" count={data && filtered.length} />
                <ProductFilters
                    view={view}
                    onChange={(change) => updateView({ page: 1, ...change })}
                    categories={data?.categories ?? []}
                    leagues={data?.leagues ?? []}
                    seasons={seasons}
                />
                {failed ? (
                    <LoadFailed onRetry={() => void load()} />
                ) : !data ? (
                    <ListLoading label="Cargando productos" />
                ) : rows.length === 0 ? (
                    <ListEmpty title="No hay resultados">Probá con otra búsqueda o quitá los filtros.</ListEmpty>
                ) : (
                    <>
                        <Items products={rows} onMore={({ id }) => setOpenId(id)} />
                        <Pager page={page} totalPages={totalPages} onChange={goTo} />
                    </>
                )}
            </section>
            {open && <ProductActionsSheet product={open} actions={actions} canTrash={isSuperAdmin} onClose={() => setOpenId(null)} />}
        </div>
    );
}
