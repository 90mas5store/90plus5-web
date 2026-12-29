'use client';

import { useState, useEffect, useMemo } from 'react';
import { Config, Brand } from '@/lib/types';
import type { CatalogTeam } from '@/lib/api/config';
import { catalogFacetsKey, loadCatalogFacets, type CatalogFacets } from '@/lib/catalog/facets';
import { GENDER_CATEGORY_SLUGS, FALLBACK_PLACEHOLDER_IMAGE } from '@/constants/catalogo';

export interface ExtendedLeague {
    nombre: string;
    imagen: string | null;
    id: string | null;
    category_id?: string | null;
    slug?: string;
    product_count?: number;
    hero_image_position_desktop?: string;
    hero_image_position_mobile?: string;
}

export function normalizeText(s: string | null | undefined): string {
    return (s || '')
        .toString()
        .toLowerCase()
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '');
}

const EMPTY_TEAMS: CatalogTeam[] = [];
const EMPTY_PRICE_RANGES: string[] = [];
const EMPTY_BRANDS: Brand[] = [];

interface UseCatalogMetadataProps {
    initialConfig?: Config | null;
    initialFacets?: CatalogFacets | null;
    categoriaParam: string | null;
    ligaParam: string | null;
}

export function useCatalogMetadata({
    initialConfig = null,
    initialFacets = null,
    categoriaParam,
    ligaParam,
}: UseCatalogMetadataProps) {
    const [config, setConfig] = useState<Config | null>(initialConfig);
    const [ligas, setLigas] = useState<ExtendedLeague[]>(initialConfig?.ligas || []);
    const [ligaSeleccionada, setLigaSeleccionada] = useState<string | null>(null);
    const [categoriaSeleccionada, setCategoriaSeleccionada] = useState<string | null>(categoriaParam || null);
    // Equipos/marcas cargados, asociados a la liga o categoría que los pidió
    const [facets, setFacets] = useState<CatalogFacets | null>(initialFacets);

    // Carga inicial de configuración si no vino precargada
    useEffect(() => {
        if (initialConfig) return;
        let isMounted = true;
        import('@/lib/api')
            .then(({ getConfig }) => getConfig())
            .then((cfg) => {
                if (!isMounted) return;
                setConfig(cfg || { categorias: [], ligas: [], marcas: [] });
                if (cfg?.ligas?.length) {
                    setLigas(cfg.ligas);
                }
            })
            .catch((err) => console.error('Error cargando configuración:', err));

        return () => {
            isMounted = false;
        };
    }, [initialConfig]);

    // Sincronización de URL con estados: cuando cambian los parámetros (o llegan las ligas)
    // se ajusta el estado durante el render, sin efecto. null = aún no sincronizado.
    const [syncedUrl, setSyncedUrl] = useState<{
        categoria: string | null;
        liga: string | null;
        ligas: ExtendedLeague[];
    } | null>(null);
    if (
        !syncedUrl ||
        syncedUrl.categoria !== categoriaParam ||
        syncedUrl.liga !== ligaParam ||
        syncedUrl.ligas !== ligas
    ) {
        setSyncedUrl({ categoria: categoriaParam, liga: ligaParam, ligas });
        setCategoriaSeleccionada(categoriaParam || null);

        if (ligaParam && ligas.length > 0) {
            const normParam = normalizeText(ligaParam);
            const foundLeague = ligas.find(
                (l) => (l.slug && normalizeText(l.slug) === normParam) || normalizeText(l.nombre) === normParam
            );
            setLigaSeleccionada(foundLeague ? foundLeague.nombre : null);
        } else {
            setLigaSeleccionada(null);
        }
    }

    // Objetos memoizados
    const selectedCategoryObj = useMemo(() => {
        if (!config?.categorias || !categoriaSeleccionada) return null;
        const normSelected = normalizeText(categoriaSeleccionada);
        return (
            config.categorias.find(
                (c) =>
                    (c.slug && normalizeText(c.slug) === normSelected) ||
                    normalizeText(c.nombre) === normSelected
            ) || null
        );
    }, [config, categoriaSeleccionada]);

    const selectedLeagueObj = useMemo(() => {
        if (!ligaSeleccionada) return null;
        const normSelected = normalizeText(ligaSeleccionada);
        const lObj = ligas.find(
            (l) =>
                (l.slug && normalizeText(l.slug) === normSelected) ||
                normalizeText(l.nombre) === normSelected
        );
        if (!lObj && ligaParam && normalizeText(ligaParam) === normSelected) {
            return { id: null, nombre: ligaParam, imagen: null, slug: ligaParam } as ExtendedLeague;
        }
        return lObj;
    }, [ligas, ligaSeleccionada, ligaParam]);

    // Equipos y marcas según liga o categoría. Se derivan de la última respuesta que
    // coincida con la selección actual (si no coincide, lista vacía): sin setState síncrono.
    const leagueId = selectedLeagueObj?.id || null;
    const categoryId = selectedCategoryObj?.id || null;
    const facetsKey = catalogFacetsKey(leagueId, categoryId);
    const needsFacets = facets?.key !== facetsKey;

    useEffect(() => {
        if (!needsFacets) return;
        let isMounted = true;
        loadCatalogFacets(leagueId, categoryId).then((loaded) => {
            if (isMounted) setFacets(loaded);
        });
        return () => {
            isMounted = false;
        };
    }, [needsFacets, leagueId, categoryId]);

    const currentFacets = facets?.key === facetsKey ? facets : null;
    const teams = currentFacets?.teams ?? EMPTY_TEAMS;
    const categoryBrands = currentFacets?.brands ?? EMPTY_BRANDS;
    const priceRanges = currentFacets?.priceRanges ?? EMPTY_PRICE_RANGES;

    const showGenderFilter = useMemo(() => {
        if (!categoriaSeleccionada) return true;
        const slug = categoriaSeleccionada.toLowerCase();
        return GENDER_CATEGORY_SLUGS.some((gc) => slug.includes(gc));
    }, [categoriaSeleccionada]);

    return {
        config,
        ligas,
        ligaSeleccionada,
        setLigaSeleccionada,
        categoriaSeleccionada,
        setCategoriaSeleccionada,
        teams,
        categoryBrands,
        priceRanges,
        selectedCategoryObj,
        selectedLeagueObj,
        showGenderFilter,
    };
}
