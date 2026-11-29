import { Product, Config } from '../types';
import { buildSearchIndex, SearchExecutionMeta, SearchIndex } from '../search/searchEngine';
import { SearchSettingsConfig } from '../search/searchSettingsTypes';

export interface SearchablePlayer {
    id: string;
    name: string;
    number: string;
    productIds: string[];
}

interface CacheStore {
    catalog: Product[] | null;
    config: Config | null;
    featured: Product[] | null;
    lastUpdated: Record<string, number> | null;
    [key: string]: unknown;
}

const memoryCache: CacheStore = {
    catalog: null,
    config: null,
    featured: null,
    lastUpdated: null,
};

export const paginatedCache = new Map<
    string,
    { data: { data: Product[]; count: number; searchMeta?: SearchExecutionMeta }; timestamp: number }
>();

let cachedSearchIndex: {
    catalogRef: Product[];
    playersRef: SearchablePlayer[];
    aliasesKey: string;
    index: SearchIndex;
} | null = null;

export function getOrBuildSearchIndex(
    catalog: Product[],
    config: Config,
    players: SearchablePlayer[],
    settings: SearchSettingsConfig
): SearchIndex {
    const aliasesKey = JSON.stringify({ aliases: settings.aliases, synonyms: settings.synonyms });
    if (
        cachedSearchIndex &&
        cachedSearchIndex.catalogRef === catalog &&
        cachedSearchIndex.playersRef === players &&
        cachedSearchIndex.aliasesKey === aliasesKey
    ) {
        return cachedSearchIndex.index;
    }

    const index = buildSearchIndex({
        products: catalog,
        categories: config.categorias || [],
        leagues: config.ligas || [],
        players,
        aliases: settings.aliases || [],
        synonyms: settings.synonyms || [],
    });

    cachedSearchIndex = { catalogRef: catalog, playersRef: players, aliasesKey, index };
    return index;
}

function safeSessionStorage(): Storage | null {
    if (typeof window === 'undefined') return null;
    try {
        return window.sessionStorage;
    } catch {
        return null;
    }
}

const REVALIDATE_INTERVAL = 10 * 60 * 1000;

export function setCache<T>(key: string, data: T) {
    const store = safeSessionStorage();
    const now = Date.now();

    memoryCache[key] = data;
    memoryCache.lastUpdated = memoryCache.lastUpdated || {};
    memoryCache.lastUpdated[key] = now;

    if (store) {
        store.setItem(`cache_${key}`, JSON.stringify({ data, timestamp: now }));
    }
}

async function refreshInBackground<T>(key: string, fetcher: () => Promise<T>) {
    try {
        const fresh = await fetcher();
        setCache(key, fresh);
        console.info(`Cache ${key} actualizada en background ✅`);
    } catch (err) {
        console.warn(`No se pudo refrescar ${key}: `, err);
    }
}

export async function getCached<T>(
    key: string,
    fetcher: () => Promise<T>,
    forceRefresh = false
): Promise<T> {
    const store = safeSessionStorage();
    const now = Date.now();

    if (forceRefresh) {
        const data = await fetcher();
        setCache(key, data);
        return data;
    }

    if (memoryCache[key] && memoryCache.lastUpdated && memoryCache.lastUpdated[key]) {
        const age = now - memoryCache.lastUpdated[key];
        if (age < REVALIDATE_INTERVAL) return memoryCache[key] as T;
    }

    if (store) {
        const cachedRaw = store.getItem(`cache_${key}`);
        if (cachedRaw) {
            try {
                const parsed = JSON.parse(cachedRaw);
                if (parsed && typeof parsed === 'object' && parsed.data) {
                    const { data, timestamp } = parsed;
                    const age = now - timestamp;

                    if (age > REVALIDATE_INTERVAL) {
                        refreshInBackground(key, fetcher);
                    }

                    memoryCache[key] = data;
                    memoryCache.lastUpdated = memoryCache.lastUpdated || {};
                    memoryCache.lastUpdated[key] = timestamp;

                    return data as T;
                }
            } catch (err) {
                console.warn('Cache corrupta en sessionStorage, ignorando...', err);
            }
        }
    }

    const data = await fetcher();
    setCache(key, data);
    return data;
}

/** 🧹 Limpia todo el caché (se llama al crear/editar/eliminar productos o configuración) */
export function clearProductCache(filter: 'all' | 'catalog' | 'config' = 'all') {
    const store = safeSessionStorage();

    if (filter === 'all' || filter === 'catalog') {
        memoryCache.catalog = null;
        memoryCache.catalog_v2 = null;
        memoryCache.featured = null;
        memoryCache.players_index = null;
        cachedSearchIndex = null;
        paginatedCache.clear();
        if (store) {
            store.removeItem('cache_catalog');
            store.removeItem('cache_catalog_v2');
            store.removeItem('cache_featured');
            store.removeItem('cache_players_index');
        }
    }

    if (filter === 'all' || filter === 'config') {
        memoryCache.config = null;
        memoryCache.search_settings = null;
        cachedSearchIndex = null;
        if (store) {
            store.removeItem('cache_config');
            store.removeItem('cache_config_v5');
            store.removeItem('cache_search_settings');
            store.removeItem('cache_shipping_zones');
        }
    }

    memoryCache.lastUpdated = {};
}
