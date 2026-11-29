'use client';

import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { Config, Product } from '@/lib/types';
import { SearchExecutionMeta } from '@/lib/search/searchEngine';
import { createClient } from '@/lib/supabase/client';

import {
    CatalogFilters,
    DEFAULT_FILTERS,
} from '@/components/catalogo/CatalogFilterPanel';
import CatalogHeroPro from '@/components/catalogo/CatalogHeroPro';
import CatalogLeagueNav from '@/components/catalogo/CatalogLeagueNav';
import CatalogControlBar from '@/components/catalogo/CatalogControlBar';
import ActiveFilterChips from '@/components/catalogo/ActiveFilterChips';
import BrandFilterChips from '@/components/catalogo/BrandFilterChips';
import ShoeSizeFilterChips from '@/components/catalogo/ShoeSizeFilterChips';
import ProductGridSection from '@/components/catalogo/ProductGridSection';

import useToastMessage from '@/hooks/useToastMessage';
import { useLiveMatches } from '@/hooks/useLiveMatches';
import { usePrefetch, useProductPrefetch } from '@/hooks/usePrefetch';
import { usePrefersReducedMotion } from '@/hooks/useOptimization';
import { useCatalogUrlSync } from '@/hooks/useCatalogUrlSync';
import { useCatalogMetadata, normalizeText } from '@/hooks/useCatalogMetadata';
import { useCatalogProducts } from '@/hooks/useCatalogProducts';

interface CatalogoContentProps {
    initialConfig?: Config | null;
    initialProducts?: Product[];
    initialTotal?: number;
    initialSearchMeta?: SearchExecutionMeta;
    topSellerIds?: string[];
}

export default function CatalogoContent({
    initialConfig = null,
    initialProducts = [],
    initialTotal = 0,
    initialSearchMeta,
    topSellerIds = [],
}: CatalogoContentProps) {
    const {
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
    } = useCatalogUrlSync();

    const liveMatches = useLiveMatches();
    const prefersReducedMotion = usePrefersReducedMotion();
    const toast = useToastMessage();

    // 1️⃣ Metadata: Ligas, Categorías, Equipos, Marcas y Carrusel
    const {
        config,
        ligas,
        ligaSeleccionada,
        setLigaSeleccionada,
        categoriaSeleccionada,
        setCategoriaSeleccionada,
        teams,
        categoryBrands,
        selectedCategoryObj,
        selectedLeagueObj,
        showGenderFilter,
        adjacentCategories,
        currentCarrusel,
    } = useCatalogMetadata({
        initialConfig,
        categoriaParam,
        ligaParam,
    });

    // 2️⃣ Estados locales de filtros
    const [equipoSeleccionado, setEquipoSeleccionado] = useState<string | null>(equipoParam || null);
    const [marcaSeleccionada, setMarcaSeleccionada] = useState<string | null>(marcaParam || null);
    const [fetchedTeamName, setFetchedTeamName] = useState<string | null>(null);
    const [catalogFilters, setCatalogFilters] = useState<CatalogFilters>({
        gender: generoParam || null,
        priceRange: precioParam || null,
        season: temporadaParam || null,
        size: tallaParam || null,
        sortBy: ordenParam || 'relevance',
    });

    // 3️⃣ Productos, Paginación y Fetching
    const {
        productos,
        totalProducts,
        searchMeta,
        loading,
        loadingMore,
        contentRef,
        shouldScrollOnFilterRef,
        availableSeasons,
        handleLoadMore,
    } = useCatalogProducts({
        initialProducts,
        initialTotal,
        initialSearchMeta,
        topSellerIds,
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
    });

    // 🛡️ Resolver nombre legible del equipo para que NUNCA se muestre un UUID al usuario
    useEffect(() => {
        if (!equipoSeleccionado) {
            setFetchedTeamName(null);
            return;
        }

        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(equipoSeleccionado);
        if (!isUuid) {
            setFetchedTeamName(equipoSeleccionado);
            return;
        }

        // 1. ¿Está en los productos cargados? (Nombre oficial del catálogo)
        const fromProducts = productos.find((p) => p.team_id === equipoSeleccionado)?.equipo;
        if (fromProducts) {
            setFetchedTeamName(fromProducts);
            return;
        }

        // 2. ¿Está en teams locales?
        const fromTeams = teams.find((t) => t.id === equipoSeleccionado)?.name;
        if (fromTeams) {
            setFetchedTeamName(fromTeams);
            return;
        }

        // 3. ¿Está en liveMatches como nombre de BD?
        const match = liveMatches[equipoSeleccionado];
        if (match) {
            const name = match.isHome
                ? (match.homeTeamDbName || match.homeShortTeam || match.homeTeam)
                : (match.awayTeamDbName || match.awayShortTeam || match.awayTeam);
            if (name) {
                setFetchedTeamName(name);
                return;
            }
        }

        // 4. Si aún no está en memoria, consultar directamente a Supabase
        let isMounted = true;
        try {
            const sb = createClient();
            sb.from('teams')
                .select('name')
                .eq('id', equipoSeleccionado)
                .single()
                .then(({ data }) => {
                    if (isMounted && data?.name) {
                        setFetchedTeamName(data.name);
                    }
                });
        } catch {
            // Ignorar errores en background
        }

        return () => {
            isMounted = false;
        };
    }, [equipoSeleccionado, teams, liveMatches, productos]);

    const activeTeamName = useMemo(() => {
        if (!equipoSeleccionado) return null;
        if (fetchedTeamName) return fetchedTeamName;
        const fromProducts = productos.find((p) => p.team_id === equipoSeleccionado)?.equipo;
        if (fromProducts) return fromProducts;
        const fromTeams = teams.find((t) => t.id === equipoSeleccionado)?.name;
        if (fromTeams) return fromTeams;
        const match = liveMatches[equipoSeleccionado];
        if (match) {
            const name = match.isHome
                ? (match.homeTeamDbName || match.homeShortTeam || match.homeTeam)
                : (match.awayTeamDbName || match.awayShortTeam || match.awayTeam);
            if (name) return name;
        }

        // Si es un UUID y aún no resuelve, NUNCA mostrar el UUID crudo
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(equipoSeleccionado);
        return isUuid ? null : equipoSeleccionado;
    }, [equipoSeleccionado, fetchedTeamName, teams, liveMatches, productos]);

    const activeBrandName = useMemo(() => {
        if (!marcaSeleccionada) return null;
        const fromBrands = categoryBrands.find((b) => b.id === marcaSeleccionada)?.name;
        if (fromBrands) return fromBrands;
        const fromProducts = productos.find((p) => p.brand_id === marcaSeleccionada)?.brand_name;
        if (fromProducts) return fromProducts;
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(marcaSeleccionada);
        return isUuid ? null : marcaSeleccionada;
    }, [marcaSeleccionada, categoryBrands, productos]);

    // 🔄 Sincronización con búsqueda del header
    const prevQueryRef = useRef(queryParam);
    useEffect(() => {
        if (queryParam !== prevQueryRef.current) {
            prevQueryRef.current = queryParam;
            if (queryParam) {
                setLigaSeleccionada(null);
                setEquipoSeleccionado(null);
                setMarcaSeleccionada(null);
                setCatalogFilters(DEFAULT_FILTERS);

                const params = new URLSearchParams(searchParams.toString());
                if (params.has('liga')) {
                    params.delete('liga');
                    router.replace(`/catalogo?${params.toString()}`, { scroll: false });
                }
            }
        }
    }, [queryParam, searchParams, router, setLigaSeleccionada]);

    // 🔗 Helper para sincronizar estado con URL
    const handleSync = useCallback(
        (overrides?: Parameters<typeof syncUrlWithFilters>[1]) => {
            syncUrlWithFilters(
                {
                    categoria: categoriaSeleccionada,
                    liga: selectedLeagueObj?.slug || ligaSeleccionada,
                    equipo: equipoSeleccionado,
                    marca: marcaSeleccionada,
                    filters: catalogFilters,
                    query: queryParam,
                },
                overrides
            );
        },
        [
            syncUrlWithFilters,
            categoriaSeleccionada,
            selectedLeagueObj?.slug,
            ligaSeleccionada,
            equipoSeleccionado,
            marcaSeleccionada,
            catalogFilters,
            queryParam,
        ]
    );

    const handleSelectLeague = useCallback((leagueName: string) => {
        const nuevaLiga = ligaSeleccionada === leagueName ? null : leagueName;
        setLigaSeleccionada(nuevaLiga);
        // Solo hacer auto-scroll si el usuario ya bajó viendo productos
        if (nuevaLiga && typeof window !== 'undefined' && window.scrollY > 300) {
            shouldScrollOnFilterRef.current = true;
        } else {
            shouldScrollOnFilterRef.current = false;
        }
        const lObj = ligas.find((l) => normalizeText(l.nombre) === normalizeText(nuevaLiga));
        handleSync({ liga: lObj?.slug || nuevaLiga || null, equipo: null, marca: null });
    }, [ligaSeleccionada, setLigaSeleccionada, shouldScrollOnFilterRef, ligas, handleSync]);

    const handleSelectBrand = useCallback((brandName: string) => {
        const brand = categoryBrands.find((b) => b.name === brandName);
        const brandId = brand?.id ?? null;
        const newBrand = marcaSeleccionada === brandId ? null : brandId;
        setMarcaSeleccionada(newBrand);
        setEquipoSeleccionado(null);
        if (newBrand && typeof window !== 'undefined' && window.scrollY > 300) {
            shouldScrollOnFilterRef.current = true;
        } else {
            shouldScrollOnFilterRef.current = false;
        }
        handleSync({ marca: newBrand, equipo: null });
    }, [categoryBrands, marcaSeleccionada, shouldScrollOnFilterRef, handleSync]);

    const handleClearAll = useCallback(() => {
        setCategoriaSeleccionada(null);
        setLigaSeleccionada(null);
        setEquipoSeleccionado(null);
        setMarcaSeleccionada(null);
        setCatalogFilters(DEFAULT_FILTERS);
        clearAllFilters();
    }, [setCategoriaSeleccionada, setLigaSeleccionada, clearAllFilters]);

    const handleSelectCategory = useCallback((slug: string) => {
        if (!slug) {
            handleClearAll();
            return;
        }
        setCategoriaSeleccionada(slug);
        setLigaSeleccionada(null);
        setEquipoSeleccionado(null);
        setMarcaSeleccionada(null);
        handleSync({ categoria: slug, liga: null, equipo: null, marca: null });
    }, [setCategoriaSeleccionada, setLigaSeleccionada, handleSync, handleClearAll]);

    const handleSelectTeam = useCallback(
        (id: string | null) => {
            const newEq = equipoSeleccionado === id ? null : id;
            setEquipoSeleccionado(newEq);
            setMarcaSeleccionada(null);
            shouldScrollOnFilterRef.current = false;
            handleSync({ equipo: newEq, marca: null });
        },
        [equipoSeleccionado, setEquipoSeleccionado, shouldScrollOnFilterRef, handleSync]
    );

    const handleClearLeague = useCallback(() => {
        setLigaSeleccionada(null);
        setEquipoSeleccionado(null);
        handleSync({ liga: null, equipo: null });
    }, [setLigaSeleccionada, handleSync]);

    // 🚀 Prefetch
    usePrefetch();
    useProductPrefetch(productos.slice(0, 4));

    // En /catalogo general: mostrar todas las ligas sin restricciones.
    // Solo cuando hay una categoría activa (ej. Futbol, Formula1, Mundial 2026), filtrar estrictamente por category_id.
    const filteredLigas = useMemo(() => {
        if (!selectedCategoryObj?.id) {
            return ligas;
        }

        return ligas.filter((l) => l.category_id === selectedCategoryObj.id);
    }, [ligas, selectedCategoryObj]);

    const isShoeCategory = useMemo(() => {
        const slug = (selectedCategoryObj?.slug || categoriaSeleccionada || '').toLowerCase();
        const name = (selectedCategoryObj?.nombre || '').toLowerCase();
        return /tenis|calzado|zapato|sneaker/i.test(`${slug} ${name}`);
    }, [selectedCategoryObj, categoriaSeleccionada]);

    return (
        <main
            className="min-h-dvh bg-[#07080a] text-white pb-24 relative overflow-hidden selection:bg-primary selection:text-white"
            style={{ paddingTop: 'calc(var(--header-height, 4.5rem) + 0.25rem)' }}
        >
            {/* Resplandor atmosférico superior centrado */}
            <div
                className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[450px] bg-primary/[0.04] blur-[140px] pointer-events-none -z-10"
                aria-hidden="true"
            />

            {/* Ancla para scroll respetando el header fijo */}
            <div ref={contentRef} className="scroll-mt-[calc(var(--header-height,4.5rem)+1rem)]" />

            {/* SEO: h1 semántico accesible */}
            <h1 className="sr-only">
                {selectedCategoryObj?.nombre || ligaSeleccionada
                    ? `Prendas y Colecciones — ${selectedCategoryObj?.nombre || ligaSeleccionada}`
                    : 'Catálogo de Ropa y Prendas Deportivas en Honduras'}
            </h1>

            {/* 1. HERO CONTEXTUAL COMPACTO (Estilo Apple / Nike Pro) */}
            <CatalogHeroPro
                categorySlug={categoriaSeleccionada}
                leagueSlug={ligaParam}
                categoryName={selectedCategoryObj?.nombre}
                leagueName={selectedLeagueObj?.nombre || ligaSeleccionada || undefined}
                teamName={activeTeamName}
                brandName={activeBrandName}
                totalProducts={totalProducts}
                leagueLogo={selectedLeagueObj?.imagen}
                onClearFilter={handleClearAll}
                onClearLeague={handleClearLeague}
            />

            {/* 2. NAVEGACIÓN UNIFICADA DE LIGAS Y CLUBES (Heredada de HomeLeagueNav) */}
            <CatalogLeagueNav
                ligas={filteredLigas}
                ligaSeleccionada={ligaSeleccionada}
                onSelectLeague={handleSelectLeague}
                teams={teams}
                equipoSeleccionado={equipoSeleccionado}
                onSelectTeam={handleSelectTeam}
                categoryName={selectedCategoryObj?.nombre}
                categorySlug={selectedCategoryObj?.slug}
            />

            {/* 3. BARRA DE CONTROL INTELIGENTE (Filtros rápidos, Orden y Drawer) */}
            <CatalogControlBar
                filters={catalogFilters}
                onFiltersChange={(newFilters) => {
                    setCatalogFilters(newFilters);
                    shouldScrollOnFilterRef.current = false;
                    handleSync({
                        temporada: newFilters.season,
                        genero: newFilters.gender,
                        precio: newFilters.priceRange,
                        talla: newFilters.size ?? null,
                        orden: newFilters.sortBy,
                    });
                }}
                totalProducts={totalProducts}
                showGender={showGenderFilter}
                isShoeCategory={isShoeCategory}
                availableSeasons={availableSeasons}
            />

            {/* FILTRO DE MARCAS (Píldoras para calzado / streetwear) */}
            {!ligaSeleccionada && currentCarrusel?.type !== 'brand' && categoryBrands.length > 0 && (
                <BrandFilterChips
                    brands={categoryBrands}
                    selectedBrandId={marcaSeleccionada}
                    onSelectBrand={(newBrand) => {
                        setMarcaSeleccionada(newBrand);
                        setEquipoSeleccionado(null);
                        handleSync({ marca: newBrand, equipo: null });
                    }}
                />
            )}

            {/* FILTRO RÁPIDO POR TALLA DE CALZADO (US / EU) */}
            {isShoeCategory && (
                <ShoeSizeFilterChips
                    selectedSize={catalogFilters.size}
                    genderFilter={catalogFilters.gender}
                    onSelectSize={(newSize) => {
                        const nextFilters = { ...catalogFilters, size: newSize };
                        setCatalogFilters(nextFilters);
                        shouldScrollOnFilterRef.current = false;
                        handleSync({ talla: newSize });
                    }}
                />
            )}

            {/* 4. BARRA DE FILTROS ACTIVOS (1-CLIC PARA ELIMINAR) */}
            <ActiveFilterChips
                queryParam={queryParam}
                categoryName={selectedCategoryObj?.nombre}
                leagueName={selectedLeagueObj?.nombre || ligaSeleccionada}
                teamName={activeTeamName}
                brandName={activeBrandName}
                filters={catalogFilters}
                onRemoveQuery={() => {
                    const params = new URLSearchParams(searchParams.toString());
                    params.delete('query');
                    params.delete('q');
                    router.replace(params.toString() ? `/catalogo?${params.toString()}` : '/catalogo', { scroll: false });
                }}
                onRemoveCategory={() => {
                    setCategoriaSeleccionada(null);
                    handleSync({ categoria: null });
                }}
                onRemoveLeague={() => {
                    setLigaSeleccionada(null);
                    handleSync({ liga: null });
                }}
                onRemoveTeam={() => {
                    setEquipoSeleccionado(null);
                    handleSync({ equipo: null });
                }}
                onRemoveBrand={() => {
                    setMarcaSeleccionada(null);
                    handleSync({ marca: null });
                }}
                onRemoveSeason={() => {
                    const newF = { ...catalogFilters, season: null };
                    setCatalogFilters(newF);
                    handleSync({ temporada: null });
                }}
                onRemoveGender={() => {
                    const newF = { ...catalogFilters, gender: null };
                    setCatalogFilters(newF);
                    handleSync({ genero: null });
                }}
                onRemovePrice={() => {
                    const newF = { ...catalogFilters, priceRange: null };
                    setCatalogFilters(newF);
                    handleSync({ precio: null });
                }}
                onRemoveSize={() => {
                    const newF = { ...catalogFilters, size: null };
                    setCatalogFilters(newF);
                    handleSync({ talla: null });
                }}
                onRemoveSort={() => {
                    const newF = { ...catalogFilters, sortBy: 'relevance' as const };
                    setCatalogFilters(newF);
                    handleSync({ orden: 'relevance' });
                }}
                onClearAll={handleClearAll}
            />

            {/* 5. GRID DE PRODUCTOS CON TARJETAS BENTO IN-FEED Y SKELETONS SHIMMER */}
            <ProductGridSection
                loading={loading}
                loadingMore={loadingMore}
                productos={productos}
                totalProducts={totalProducts}
                topSellerIds={topSellerIds}
                liveMatches={liveMatches}
                queryParam={queryParam}
                searchMeta={searchMeta}
                isShoeCategory={isShoeCategory}
                onPersonalizar={(item) =>
                    toast.loading(
                        item?.allows_customization === false
                            ? 'Abriendo producto...'
                            : 'Abriendo personalización...'
                    )
                }
                onClearFilters={handleClearAll}
                onLoadMore={handleLoadMore}
            />
        </main>
    );
}
