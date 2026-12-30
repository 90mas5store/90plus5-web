/**
 * API Pública Modular de 90+5 Store
 * Re-exporta cada dominio independiente desde `src/lib/api/*` manteniendo 100% compatibilidad de imports.
 */

export type { SortOption, CatalogParams } from './api/adapters';
export { adaptSupabaseProductToProduct } from './api/adapters';

export { clearProductCache } from './api/cache';

export type { SearchablePlayer } from './api/players';
export {
    getPlayersByTeam,
    getPlayersByProduct,
    getSearchablePlayers,
    findPlayersForSearch,
} from './api/players';

export {
    getConfig,
    getBanners,
    getShippingZones,
    getSearchSettingsClient,
    getTeamsByLeague,
    getTeamsByCategory,
    getBrandsByCategory,
} from './api/config';

export {
    getCatalog,
    getFeatured,
    fetchProductsByTeamIds,
    getProductOptionsFromSupabase,
    getProductById,
} from './api/products';

export { getCatalogPaginated } from './api/catalogPaginated';
export { getFilterRows } from './api/filterRows';
