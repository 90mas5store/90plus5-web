'use client';

import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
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
import CatalogSeoIntro from '@/components/catalogo/CatalogSeoIntro';
import type { CatalogSeoContent } from '@/lib/catalog/catalogEntities';

import useToastMessage from '@/hooks/useToastMessage';
import { useLiveMatches } from '@/hooks/useLiveMatches';
import { usePrefetch, useProductPrefetch } from '@/hooks/usePrefetch';
import { usePrefersReducedMotion } from '@/hooks/useOptimization';
import { useCatalogUrlSync } from '@/hooks/useCatalogUrlSync';
import { useCatalogMetadata, normalizeText } from '@/hooks/useCatalogMetadata';
import { useCatalogProducts } from '@/hooks/useCatalogProducts';
import { humanizeSlug } from '@/lib/utils/slug';
import { buildCatalogHref, resolveCatalogUrl, CATALOG_BASE_PATH, entityMatches, entityUrlValue, normalizePathSlug } from '@/lib/seo/catalogRoutes';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface CatalogoContentProps {
    initialConfig?: Config | null;
    initialProducts?: Product[];
    initialTotal?: number;
    initialSearchMeta?: SearchExecutionMeta;
    topSellerIds?: string[];
    rankedIds?: string[];
    /** Texto de la página limpia (solo en /camisetas, /ligas, /categorias, /marcas) */
    seoContent?: CatalogSeoContent | null;
    /** Nombre real del equipo de la ruta limpia (/camisetas/{slug}), resuelto en el servidor */
    routeTeam?: { slug: string; name: string; isShoe?: boolean } | null;
}

export default function CatalogoContent({
    initialConfig = null,
    initialProducts = [],
    initialTotal = 0,
    initialSearchMeta,
    topSellerIds = [],
    rankedIds,
    seoContent = null,
    routeTeam = null,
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
    const pathname = usePathname();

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

    // 2️⃣ Estados locales de filtros (sincronizados con la URL al navegar con Atrás/Adelante)
    const [equipoSeleccionado, setEquipoSeleccionado] = useState<string | null>(equipoParam || null);
    const [marcaSeleccionada, setMarcaSeleccionada] = useState<string | null>(marcaParam || null);
    const [lastEntityParams, setLastEntityParams] = useState({ equipo: equipoParam, marca: marcaParam });
    if (equipoParam !== lastEntityParams.equipo || marcaParam !== lastEntityParams.marca) {
        setLastEntityParams({ equipo: equipoParam, marca: marcaParam });
        if (equipoParam !== lastEntityParams.equipo) setEquipoSeleccionado(equipoParam || null);
        if (marcaParam !== lastEntityParams.marca) setMarcaSeleccionada(marcaParam || null);
    }
    // Nombre de equipo traído de Supabase cuando solo tenemos el UUID (asociado a ese id)
    const [remoteTeam, setRemoteTeam] = useState<{ id: string; name: string; slug: string | null } | null>(null);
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
    });

    // 🛡️ Nombre legible del equipo resuelto con lo que ya está en memoria (nunca un UUID).
    // equipoSeleccionado es el slug (URL limpia) o, en URLs viejas, el id.
    const selectedTeamObj = useMemo(
        () => (equipoSeleccionado ? teams.find((t) => entityMatches(t, equipoSeleccionado)) ?? null : null),
        [equipoSeleccionado, teams]
    );
    const localTeamName = useMemo(() => {
        if (!equipoSeleccionado) return null;
        if (routeTeam && routeTeam.slug === equipoSeleccionado) return routeTeam.name;
        if (selectedTeamObj) return selectedTeamObj.name;
        const fromProducts = productos.find((p) => p.team_id === equipoSeleccionado)?.equipo;
        if (fromProducts) return fromProducts;
        const match = liveMatches[equipoSeleccionado];
        if (match) {
            const name = match.isHome
                ? (match.homeTeamDbName || match.homeShortTeam || match.homeTeam)
                : (match.awayTeamDbName || match.awayShortTeam || match.awayTeam);
            if (name) return name;
        }
        return null;
    }, [equipoSeleccionado, routeTeam, selectedTeamObj, liveMatches, productos]);

    // Si solo tenemos un UUID que no está en la lista de equipos, se consulta a Supabase
    // (nombre + slug para reescribir la URL limpia). setState en callback asíncrono.
    const needsRemoteTeam =
        Boolean(equipoSeleccionado) && !selectedTeamObj && UUID_PATTERN.test(equipoSeleccionado || '');
    useEffect(() => {
        if (!needsRemoteTeam || !equipoSeleccionado) return;
        let isMounted = true;
        const teamId = equipoSeleccionado;
        try {
            createClient()
                .from('teams')
                .select('name, slug')
                .eq('id', teamId)
                .single()
                .then(({ data }) => {
                    if (isMounted && data?.name) setRemoteTeam({ id: teamId, name: data.name, slug: data.slug ?? null });
                });
        } catch {
            // Ignorar errores en background
        }
        return () => {
            isMounted = false;
        };
    }, [needsRemoteTeam, equipoSeleccionado]);

    const activeTeamName = useMemo(() => {
        if (!equipoSeleccionado) return null;
        if (localTeamName) return localTeamName;
        if (remoteTeam && remoteTeam.id === equipoSeleccionado) return remoteTeam.name;
        // UUID sin resolver: nunca mostrarlo. Slug ("real-madrid") → "Real Madrid"
        return UUID_PATTERN.test(equipoSeleccionado) ? null : humanizeSlug(equipoSeleccionado);
    }, [equipoSeleccionado, localTeamName, remoteTeam]);

    const activeBrandName = useMemo(() => {
        if (!marcaSeleccionada) return null;
        const fromBrands = categoryBrands.find((b) => entityMatches(b, marcaSeleccionada))?.name;
        if (fromBrands) return fromBrands;
        const fromProducts = productos.find((p) => p.brand_id === marcaSeleccionada)?.brand_name;
        if (fromProducts) return fromProducts;
        return UUID_PATTERN.test(marcaSeleccionada) ? null : humanizeSlug(marcaSeleccionada);
    }, [marcaSeleccionada, categoryBrands, productos]);

    // 🔄 Sincronización con búsqueda del header: una búsqueda nueva limpia los filtros
    // (ajuste de estado durante el render; la URL se corrige en un efecto aparte)
    const [lastQueryParam, setLastQueryParam] = useState(queryParam);
    if (queryParam !== lastQueryParam) {
        setLastQueryParam(queryParam);
        if (queryParam) {
            setLigaSeleccionada(null);
            setEquipoSeleccionado(null);
            setMarcaSeleccionada(null);
            setCatalogFilters(DEFAULT_FILTERS);
        }
    }

    // Efecto externo: al llegar una búsqueda NUEVA, quitar ?liga= de la URL
    // (solo cuando cambia la búsqueda, para permitir filtrar por liga dentro de ella)
    const lastUrlQueryRef = useRef(queryParam);
    useEffect(() => {
        if (queryParam === lastUrlQueryRef.current) return;
        lastUrlQueryRef.current = queryParam;
        if (!queryParam) return;
        const current = resolveCatalogUrl(pathname || CATALOG_BASE_PATH, new URLSearchParams(searchParams.toString()));
        if (current.liga) {
            router.replace(buildCatalogHref({ ...current, liga: null }), { scroll: false });
        }
    }, [queryParam, searchParams, router, pathname]);

    // 🔗 Helper para sincronizar estado con URL
    const handleSync = useCallback(
        (overrides?: Parameters<typeof syncUrlWithFilters>[1]) => {
            const catSlug = normalizePathSlug(selectedCategoryObj?.slug || categoriaSeleccionada) || categoriaSeleccionada;
            const leagueSlug = normalizePathSlug(selectedLeagueObj?.slug || ligaSeleccionada) || ligaSeleccionada;
            syncUrlWithFilters(
                {
                    categoria: catSlug,
                    liga: leagueSlug,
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
            selectedCategoryObj?.slug,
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
        setEquipoSeleccionado(null);
        setMarcaSeleccionada(null);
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
        const brandValue = brand ? entityUrlValue(brand) : null;
        const newBrand = brand && entityMatches(brand, marcaSeleccionada) ? null : brandValue;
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

    // 🔁 URLs viejas con UUID (?equipo=067d…): en cuanto se conoce el slug del equipo,
    // se reescribe la URL a la forma limpia (/categorias/{cat}/{liga}/{slug}, /ligas/{liga}/{slug} o /camisetas/{slug}).
    const upgradeTeamSlug = selectedTeamObj
        ? entityUrlValue(selectedTeamObj)
        : remoteTeam && remoteTeam.id === equipoSeleccionado
        ? entityUrlValue(remoteTeam)
        : null;
    useEffect(() => {
        if (!equipoSeleccionado || !upgradeTeamSlug) return;
        if (!UUID_PATTERN.test(equipoSeleccionado) || upgradeTeamSlug === equipoSeleccionado) return;
        const current = resolveCatalogUrl(pathname || CATALOG_BASE_PATH, new URLSearchParams(searchParams.toString()));
        router.replace(buildCatalogHref({ ...current, equipo: upgradeTeamSlug }), { scroll: false });
    }, [equipoSeleccionado, upgradeTeamSlug, pathname, searchParams, router]);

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
        <div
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

            {/* El único H1 de la página lo pone CatalogHeroPro (visible, según el filtro activo) */}
            {/* 1. HERO CONTEXTUAL COMPACTO (Estilo Apple / Nike Pro) */}
            <CatalogHeroPro
                categorySlug={categoriaSeleccionada}
                leagueSlug={ligaParam}
                categoryName={selectedCategoryObj?.nombre}
                leagueName={selectedLeagueObj?.nombre || ligaSeleccionada || undefined}
                teamName={activeTeamName}
                isShoeTeam={Boolean(routeTeam?.isShoe && equipoSeleccionado === routeTeam.slug)}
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
                    const current = resolveCatalogUrl(pathname || CATALOG_BASE_PATH, new URLSearchParams(searchParams.toString()));
                    router.replace(buildCatalogHref({ ...current, query: null }), { scroll: false });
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
            <h2 className="sr-only">Productos disponibles</h2>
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

            {/* 6. TEXTO DE LA PÁGINA (equipo/liga/categoría/marca): contexto para el cliente y para Google */}
            {seoContent && <CatalogSeoIntro content={seoContent} />}
        </div>
    );
}
