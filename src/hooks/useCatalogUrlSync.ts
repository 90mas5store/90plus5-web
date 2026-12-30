'use client';

import { useCallback, useMemo } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { filtersFromUrl, filtersToUrl, type CatalogFilters } from '@/lib/catalog/filters';
import { buildCatalogHref, resolveCatalogUrl, CATALOG_BASE_PATH } from '@/lib/seo/catalogRoutes';

/** Cambiar uno de estos abre otra página: Atrás vuelve a la anterior. Los filtros reescriben la misma. */
const PAGE_KEYS = ['categoria', 'liga', 'equipo', 'marca'] as const;

/**
 * Lee y escribe el estado del catálogo en la URL. Entiende tanto las rutas limpias
 * (/camisetas/real-madrid, /ligas/…) como /catalogo?… y siempre escribe la forma canónica.
 */
export function useCatalogUrlSync() {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const values = useMemo(
        () => resolveCatalogUrl(pathname || CATALOG_BASE_PATH, new URLSearchParams(searchParams.toString())),
        [pathname, searchParams]
    );

    const categoriaParam = values.categoria || null;
    const queryParam = values.query || null;
    const ligaParam = values.liga || null;
    const equipoParam = values.equipo || null;
    const marcaParam = values.marca || null;
    const urlFilters = useMemo(() => filtersFromUrl(values), [values]);

    const syncUrlWithFilters = useCallback((
        currentValues: {
            categoria: string | null;
            liga: string | null;
            equipo: string | null;
            marca: string | null;
            filters: CatalogFilters;
            query: string | null;
        },
        overrides?: {
            categoria?: string | null;
            liga?: string | null;
            equipo?: string | null;
            marca?: string | null;
            filters?: CatalogFilters;
            query?: string | null;
        }
    ) => {
        const pick = <K extends Exclude<keyof NonNullable<typeof overrides>, 'filters'>>(key: K, fallback: string | null) =>
            overrides && key in overrides ? overrides[key] : fallback;

        const href = buildCatalogHref({
            categoria: pick('categoria', currentValues.categoria),
            liga: pick('liga', currentValues.liga),
            equipo: pick('equipo', currentValues.equipo),
            marca: pick('marca', currentValues.marca),
            ...filtersToUrl(overrides?.filters ?? currentValues.filters),
            query: pick('query', currentValues.query),
        });

        const currentQs = searchParams.toString();
        const currentHref = currentQs ? `${pathname}?${currentQs}` : pathname;
        if (href !== currentHref) {
            const opensPage = PAGE_KEYS.some((key) => overrides && key in overrides);
            router[opensPage ? 'push' : 'replace'](href, { scroll: false });
        }
    }, [router, searchParams, pathname]);

    const openFullCatalog = useCallback(() => {
        router.push(CATALOG_BASE_PATH, { scroll: false });
    }, [router]);

    return {
        router,
        searchParams,
        categoriaParam,
        queryParam,
        ligaParam,
        equipoParam,
        marcaParam,
        urlFilters,
        syncUrlWithFilters,
        openFullCatalog,
    };
}
