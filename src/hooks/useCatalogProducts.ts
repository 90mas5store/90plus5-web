'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Product, Config, Category } from '@/lib/types';
import { SearchExecutionMeta } from '@/lib/search/searchEngine';
import { CatalogFilters } from '@/lib/catalog/filters';
import { parsePriceRange } from '@/lib/catalog/priceRanges';
import { ToastHook } from '@/types/checkout';
import { PRODUCTS_PER_PAGE } from '@/constants/catalogo';
import { ExtendedLeague } from './useCatalogMetadata';
import { useReturnToList } from './useReturnToList';

interface UseCatalogProductsProps {
    initialProducts?: Product[];
    initialTotal?: number;
    initialPage?: number;
    initialSearchMeta?: SearchExecutionMeta;
    topSellerIds?: string[];
    rankedIds?: string[];
    queryParam: string | null;
    selectedCategoryObj: Category | null | undefined;
    selectedLeagueObj: ExtendedLeague | null | undefined;
    equipoSeleccionado: string | null;
    marcaSeleccionada: string | null;
    catalogFilters: CatalogFilters;
    config: Config | null;
    categoriaParam: string | null;
    ligaParam: string | null;
    toast: ToastHook;
}

export function useCatalogProducts({
    initialProducts = [],
    initialTotal = 0,
    initialPage = 1,
    initialSearchMeta,
    topSellerIds = [],
    rankedIds,
    queryParam,
    selectedCategoryObj,
    selectedLeagueObj,
    equipoSeleccionado,
    marcaSeleccionada,
    catalogFilters,
    config,
    categoriaParam,
    ligaParam,
    toast,
}: UseCatalogProductsProps) {
    // Al volver con Atrás, el listado sigue como estaba; si no, empieza con lo que mandó el servidor
    const { returnedList, takeReturnedList, rememberList } = useReturnToList();
    const startProducts = returnedList?.products ?? initialProducts;
    const startPage = returnedList?.firstPage ?? initialPage;
    const startPageCount = Math.max(Math.ceil(startProducts.length / PRODUCTS_PER_PAGE), 1);

    const [productos, setProductos] = useState<Product[]>(startProducts);
    const [totalProducts, setTotalProducts] = useState(returnedList?.total ?? initialTotal);
    const [searchMeta, setSearchMeta] = useState<SearchExecutionMeta | undefined>(
        returnedList ? returnedList.searchMeta : initialSearchMeta
    );
    const [firstPage, setFirstPage] = useState(startPage);
    const [page, setPage] = useState(startPage + startPageCount - 1);
    // La primera tanda ya está: solo se vuelve a pedir si cambia algún filtro
    const isServerRenderedRef = useRef(startProducts.length > 0);
    const [loading, setLoading] = useState(!startProducts.length);
    const [loadingMore, setLoadingMore] = useState(false);

    const contentRef = useRef<HTMLDivElement>(null);
    const shouldScrollOnFilterRef = useRef(false);
    // Solo cuenta el último pedido: una respuesta lenta no pisa a la de un filtro más reciente
    const latestRequestRef = useRef(0);

    const fetchProducts = useCallback(
        async (pageNum: number, isAppend: boolean) => {
            if (!config && (categoriaParam || ligaParam)) return;
            const request = ++latestRequestRef.current;

            if (config && categoriaParam && !selectedCategoryObj) {
                setProductos([]);
                setTotalProducts(0);
                setLoading(false);
                return;
            }

            try {
                setLoading(!isAppend);
                setLoadingMore(isAppend);

                const price = catalogFilters.priceRange ? parsePriceRange(catalogFilters.priceRange) : null;

                const { getCatalogPaginated } = await import('@/lib/api');
                const { data, count, searchMeta: nextMeta } = await getCatalogPaginated({
                    page: pageNum,
                    limit: PRODUCTS_PER_PAGE,
                    query: queryParam || '',
                    categoryId: selectedCategoryObj?.id,
                    leagueId: selectedLeagueObj?.id,
                    teamId: equipoSeleccionado ?? undefined,
                    brandId: marcaSeleccionada ?? undefined,
                    color: catalogFilters.color ?? undefined,
                    kit: catalogFilters.kit ?? undefined,
                    gender: catalogFilters.gender ?? undefined,
                    season: catalogFilters.season ?? undefined,
                    size: catalogFilters.size ?? undefined,
                    version: catalogFilters.version ?? undefined,
                    sortBy: catalogFilters.sortBy,
                    priceMin: price?.min,
                    priceMax: price?.max,
                    topSellerIds,
                    rankedIds,
                });
                if (request !== latestRequestRef.current) return;

                if (isAppend) {
                    setProductos((prev) => [...prev, ...data]);
                } else {
                    setProductos(data);
                    setSearchMeta(queryParam ? nextMeta : undefined);
                    if (shouldScrollOnFilterRef.current && contentRef.current) {
                        const headerHeight = typeof window !== 'undefined'
                            ? (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height')) || 72)
                            : 72;
                        const element = contentRef.current;
                        const y = element.getBoundingClientRect().top + window.pageYOffset - (headerHeight + 16);
                        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
                        shouldScrollOnFilterRef.current = false;
                    }
                }

                setTotalProducts(count);
            } catch (error) {
                if (request !== latestRequestRef.current) return;
                console.error('Error cargando productos paginados:', error);
                toast.error('Error al cargar productos.');
            } finally {
                if (request === latestRequestRef.current) {
                    setLoading(false);
                    setLoadingMore(false);
                }
            }
        },
        [
            queryParam,
            selectedCategoryObj,
            selectedLeagueObj,
            equipoSeleccionado,
            marcaSeleccionada,
            catalogFilters,
            toast,
            config,
            categoriaParam,
            ligaParam,
            topSellerIds,
            rankedIds,
        ]
    );

    useEffect(() => {
        if (isServerRenderedRef.current) {
            isServerRenderedRef.current = false;
            return;
        }
        const returned = takeReturnedList();
        if (returned) {
            latestRequestRef.current++;
            setProductos(returned.products);
            setTotalProducts(returned.total);
            setSearchMeta(returned.searchMeta);
            setFirstPage(returned.firstPage);
            setPage(returned.firstPage + Math.ceil(returned.products.length / PRODUCTS_PER_PAGE) - 1);
            setLoading(false);
            setLoadingMore(false);
            return;
        }
        setFirstPage(1);
        setPage(1);
        fetchProducts(1, false);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        queryParam,
        selectedCategoryObj,
        selectedLeagueObj,
        equipoSeleccionado,
        marcaSeleccionada,
        catalogFilters,
    ]);

    useEffect(() => {
        if (loading || !productos.length) return;
        return rememberList({ firstPage, total: totalProducts, products: productos, searchMeta });
    }, [loading, productos, firstPage, totalProducts, searchMeta, rememberList]);

    const handleLoadMore = () => {
        if (loading) return;
        const nextPage = page + 1;
        setPage(nextPage);
        fetchProducts(nextPage, true);
    };

    return {
        productos,
        totalProducts,
        searchMeta,
        loading,
        loadingMore,
        firstPage,
        lastPage: page,
        contentRef,
        shouldScrollOnFilterRef,
        handleLoadMore,
        setProductos,
    };
}
