'use client';

import { useCallback, useMemo } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { SortOption, CatalogFilters } from '@/components/catalogo/CatalogFilterPanel';
import { buildCatalogHref, resolveCatalogUrl, CATALOG_BASE_PATH } from '@/lib/seo/catalogRoutes';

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
    const temporadaParam = values.temporada || null;
    const generoParam = values.genero || null;
    const precioParam = values.precio || null;
    const tallaParam = values.talla || null;
    const versionParam = values.version || null;
    const ordenParam = (values.orden || null) as SortOption | null;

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
            temporada?: string | null;
            genero?: string | null;
            precio?: string | null;
            talla?: string | null;
            orden?: string | null;
            query?: string | null;
        }
    ) => {
        const pick = <K extends keyof NonNullable<typeof overrides>>(key: K, fallback: string | null | undefined) =>
            overrides && key in overrides ? overrides[key] : fallback;

        const href = buildCatalogHref({
            categoria: pick('categoria', currentValues.categoria),
            liga: pick('liga', currentValues.liga),
            equipo: pick('equipo', currentValues.equipo),
            marca: pick('marca', currentValues.marca),
            temporada: pick('temporada', currentValues.filters.season),
            genero: pick('genero', currentValues.filters.gender),
            precio: pick('precio', currentValues.filters.priceRange),
            talla: pick('talla', currentValues.filters.size ?? null),
            orden: pick('orden', currentValues.filters.sortBy),
            query: pick('query', currentValues.query),
            version: versionParam,
        });

        const currentQs = searchParams.toString();
        const currentHref = currentQs ? `${pathname}?${currentQs}` : pathname;
        if (href !== currentHref) {
            router.replace(href, { scroll: false });
        }
    }, [router, searchParams, pathname, versionParam]);

    const clearAllFilters = useCallback(() => {
        router.replace(CATALOG_BASE_PATH, { scroll: false });
    }, [router]);

    return {
        router,
        searchParams,
        categoriaParam,
        queryParam,
        ligaParam,
        equipoParam,
        marcaParam,
        temporadaParam,
        generoParam,
        precioParam,
        tallaParam,
        versionParam,
        ordenParam,
        syncUrlWithFilters,
        clearAllFilters,
    };
}
