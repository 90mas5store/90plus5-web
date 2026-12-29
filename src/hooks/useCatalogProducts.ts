'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Product, Config, Category } from '@/lib/types';
import { SearchExecutionMeta } from '@/lib/search/searchEngine';
import { CatalogFilters } from '@/lib/catalog/filters';
import { ToastHook } from '@/types/checkout';
import { PRODUCTS_PER_PAGE } from '@/constants/catalogo';
import { ExtendedLeague } from './useCatalogMetadata';

function extractSeasonYear(season: string): number {
    const match = season.match(/^(\d{4})/);
    return match ? parseInt(match[1], 10) : 0;
}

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
    versionParam?: string | null;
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
    versionParam,
    toast,
}: UseCatalogProductsProps) {
    const [productos, setProductos] = useState<Product[]>(initialProducts);
    const [totalProducts, setTotalProducts] = useState(initialTotal);
    const [searchMeta, setSearchMeta] = useState<SearchExecutionMeta | undefined>(initialSearchMeta);
    const [firstPage, setFirstPage] = useState(initialPage);
    const [page, setPage] = useState(initialPage);
    // El servidor ya entregó la primera tanda: solo se vuelve a pedir si cambia algún filtro
    const isServerRenderedRef = useRef(initialProducts.length > 0);
    const [loading, setLoading] = useState(!initialProducts.length);
    const [loadingMore, setLoadingMore] = useState(false);

    const contentRef = useRef<HTMLDivElement>(null);
    const shouldScrollOnFilterRef = useRef(false);

    const [knownSeasons, setKnownSeasons] = useState<string[]>([]);

    useEffect(() => {
        if (initialProducts && initialProducts.length > 0) {
            const set = new Set<string>();
            initialProducts.forEach((p) => {
                if (p.season) set.add(p.season);
            });
            setKnownSeasons(Array.from(set));
        }
    }, [initialProducts]);

    useEffect(() => {
        if (productos.length > 0) {
            setKnownSeasons((prev) => {
                const set = new Set(prev);
                productos.forEach((p) => {
                    if (p.season) set.add(p.season);
                });
                return Array.from(set);
            });
        }
    }, [productos]);

    const availableSeasons = useMemo(() => {
        const seasons = new Set<string>(knownSeasons);
        productos.forEach((p) => {
            if (p.season) seasons.add(p.season);
        });
        return Array.from(seasons).sort((a, b) => extractSeasonYear(b) - extractSeasonYear(a));
    }, [knownSeasons, productos]);

    const fetchProducts = useCallback(
        async (pageNum: number, isAppend: boolean) => {
            if (!config && (categoriaParam || ligaParam)) return;

            if (config && categoriaParam && !selectedCategoryObj) {
                setProductos([]);
                setTotalProducts(0);
                setLoading(false);
                return;
            }

            try {
                if (!isAppend) setLoading(true);
                else setLoadingMore(true);

                let priceMin: number | undefined;
                let priceMax: number | undefined;
                if (catalogFilters.priceRange) {
                    const [min, max] = catalogFilters.priceRange.split('-').map(Number);
                    priceMin = min;
                    priceMax = max;
                }

                const { getCatalogPaginated } = await import('@/lib/api');
                const { data, count, searchMeta: nextMeta } = await getCatalogPaginated({
                    page: pageNum,
                    limit: PRODUCTS_PER_PAGE,
                    query: queryParam || '',
                    categoryId: selectedCategoryObj?.id,
                    leagueId: selectedLeagueObj?.id,
                    teamId: equipoSeleccionado ?? undefined,
                    brandId: marcaSeleccionada ?? undefined,
                    gender: catalogFilters.gender ?? undefined,
                    season: catalogFilters.season ?? undefined,
                    size: catalogFilters.size ?? undefined,
                    version: versionParam ?? undefined,
                    sortBy: catalogFilters.sortBy,
                    priceMin,
                    priceMax,
                    topSellerIds,
                    rankedIds,
                });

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
                console.error('Error cargando productos paginados:', error);
                toast.error('Error al cargar productos.');
            } finally {
                setLoading(false);
                setLoadingMore(false);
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
            versionParam,
            topSellerIds,
            rankedIds,
        ]
    );

    useEffect(() => {
        if (isServerRenderedRef.current) {
            isServerRenderedRef.current = false;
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
        versionParam,
    ]);

    const handleLoadMore = () => {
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
        availableSeasons,
        handleLoadMore,
        setProductos,
    };
}
