'use client';

import { useState, useEffect, useMemo } from 'react';
import { Config, Brand } from '@/lib/types';
import {
    getConfig,
    getTeamsByLeague,
    getTeamsByCategory,
    getBrandsByCategory,
} from '@/lib/api';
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

type CatalogTeam = { id: string; name: string; slug: string | null; logo_url: string | null };
const EMPTY_TEAMS: CatalogTeam[] = [];
const EMPTY_BRANDS: Brand[] = [];

interface UseCatalogMetadataProps {
    initialConfig?: Config | null;
    categoriaParam: string | null;
    ligaParam: string | null;
}

export function useCatalogMetadata({
    initialConfig = null,
    categoriaParam,
    ligaParam,
}: UseCatalogMetadataProps) {
    const [config, setConfig] = useState<Config | null>(initialConfig);
    const [ligas, setLigas] = useState<ExtendedLeague[]>(initialConfig?.ligas || []);
    const [ligaSeleccionada, setLigaSeleccionada] = useState<string | null>(null);
    const [categoriaSeleccionada, setCategoriaSeleccionada] = useState<string | null>(categoriaParam || null);
    // Equipos/marcas cargados, asociados a la liga o categoría que los pidió
    const [teamsResult, setTeamsResult] = useState<{ key: string; items: CatalogTeam[] } | null>(null);
    const [brandsResult, setBrandsResult] = useState<{ key: string; items: Brand[] } | null>(null);

    // Carga inicial de configuración si no vino precargada
    useEffect(() => {
        if (initialConfig) return;
        let isMounted = true;
        getConfig()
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
    const sourceKey = leagueId ? `liga:${leagueId}` : categoryId ? `categoria:${categoryId}` : null;

    useEffect(() => {
        if (!sourceKey) return;
        let isMounted = true;
        if (leagueId) {
            getTeamsByLeague(leagueId).then((t) => {
                if (isMounted) setTeamsResult({ key: sourceKey, items: t });
            });
        } else if (categoryId) {
            getTeamsByCategory(categoryId).then((t) => {
                if (isMounted) setTeamsResult({ key: sourceKey, items: t });
            });
            getBrandsByCategory(categoryId).then((b) => {
                if (isMounted) setBrandsResult({ key: sourceKey, items: b });
            });
        }
        return () => {
            isMounted = false;
        };
    }, [sourceKey, leagueId, categoryId]);

    const teams = useMemo(
        () => (teamsResult && teamsResult.key === sourceKey ? teamsResult.items : EMPTY_TEAMS),
        [teamsResult, sourceKey]
    );
    // Las marcas solo aplican cuando la selección es una categoría (no una liga)
    const categoryBrands = useMemo(
        () => (!leagueId && brandsResult && brandsResult.key === sourceKey ? brandsResult.items : EMPTY_BRANDS),
        [brandsResult, sourceKey, leagueId]
    );

    const showGenderFilter = useMemo(() => {
        if (!categoriaSeleccionada) return true;
        const slug = categoriaSeleccionada.toLowerCase();
        return GENDER_CATEGORY_SLUGS.some((gc) => slug.includes(gc));
    }, [categoriaSeleccionada]);

    const adjacentCategories = useMemo(() => {
        if (!config?.categorias) return [];
        return config.categorias.map((c) => c.slug).slice(0, 4);
    }, [config]);

    // Carrusel dinámico de ligas vs marcas
    const currentCarrusel = useMemo(() => {
        let ligasDisponibles = ligas;
        if (selectedCategoryObj && selectedCategoryObj.id) {
            ligasDisponibles = ligas.filter((l) => l.category_id === selectedCategoryObj.id);
        }

        // Priorizar en el carrusel las ligas que tienen inventario activo disponible
        ligasDisponibles = [...ligasDisponibles].sort((a, b) => {
            const countA = a.product_count ?? 0;
            const countB = b.product_count ?? 0;
            if (countA > 0 && countB === 0) return -1;
            if (countB > 0 && countA === 0) return 1;
            return 0;
        });

        if (ligasDisponibles.length > 0) {
            return {
                type: 'liga' as const,
                title: null,
                items: ligasDisponibles.map((l) => ({
                    nombre: l.nombre,
                    imagen: l.imagen || FALLBACK_PLACEHOLDER_IMAGE,
                    slug: l.slug,
                })),
            };
        }

        if (categoryBrands.length > 0) {
            return {
                type: 'brand' as const,
                title: null,
                items: categoryBrands.map((b) => ({
                    nombre: b.name,
                    imagen: b.logo_url || FALLBACK_PLACEHOLDER_IMAGE,
                    id: b.id,
                })),
            };
        }

        return null;
    }, [selectedCategoryObj, ligas, categoryBrands]);

    return {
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
    };
}
