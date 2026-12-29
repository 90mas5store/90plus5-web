'use client';

import { useCallback, useState } from 'react';
import type { AdminSize, CatalogItem } from '@/types/adminProduct';
import type { ProductCatalogData } from '../productAdminService';

const EMPTY: ProductCatalogData = {
    teams: [],
    leagues: [],
    categories: [],
    brands: [],
    allSizes: [],
    allPatches: [],
    prices: [],
    featuredProducts: [],
    existingModelGroups: [],
    existingColors: [],
};

const addByName = (list: CatalogItem[], item: CatalogItem) =>
    list.some((i) => i.id === item.id) ? list : [...list, item].sort((a, b) => a.name.localeCompare(b.name));

/** Listas de la tienda que usa el formulario, con lo que se crea sin salir de él. */
export function useProductCatalogs() {
    const [catalogs, setCatalogs] = useState<ProductCatalogData>(EMPTY);

    const addTeam = useCallback((team: CatalogItem) => setCatalogs((c) => ({ ...c, teams: addByName(c.teams, team) })), []);
    const addBrand = useCallback((brand: CatalogItem) => setCatalogs((c) => ({ ...c, brands: addByName(c.brands, brand) })), []);
    const addSize = useCallback((size: AdminSize) => setCatalogs((c) => ({ ...c, allSizes: [...c.allSizes, size] })), []);

    return { catalogs, setCatalogs, addTeam, addBrand, addSize };
}
