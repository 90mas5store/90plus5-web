/** Cómo quedó la lista de productos la última vez en esta pestaña: se vuelve al mismo lugar después de editar. */
const KEY = '90plus5:admin-product-list';

export const CATALOG_STATUSES = ['all', 'active', 'inactive', 'featured'] as const;
export type FilterStatus = (typeof CATALOG_STATUSES)[number];

export interface CatalogView {
    mode: 'grid' | 'list';
    search: string;
    category: string;
    league: string;
    gender: string;
    season: string;
    status: FilterStatus;
    page: number;
}

export const DEFAULT_VIEW: CatalogView = { mode: 'grid', search: '', category: 'all', league: 'all', gender: 'all', season: 'all', status: 'all', page: 1 };

interface SavedCatalog {
    view: CatalogView;
    scroll: number;
}

/** Descarta lo que no tenga la forma esperada: el almacenamiento puede ser de una versión anterior. */
export function parseSavedCatalog(raw: string | null): SavedCatalog {
    let data: { view?: Partial<Record<keyof CatalogView, unknown>>; scroll?: unknown } | null = null;
    try {
        data = JSON.parse(raw ?? 'null');
    } catch {
        // Dato dañado: se empieza de cero
    }
    const view = { ...DEFAULT_VIEW };
    for (const key of ['search', 'category', 'league', 'gender', 'season'] as const) {
        const value = data?.view?.[key];
        if (typeof value === 'string') view[key] = value;
    }
    if (data?.view?.mode === 'list') view.mode = 'list';
    const status = CATALOG_STATUSES.find((s) => s === data?.view?.status);
    if (status) view.status = status;
    const page = data?.view?.page;
    if (typeof page === 'number' && page >= 1) view.page = Math.floor(page);
    return { view, scroll: typeof data?.scroll === 'number' ? Math.max(0, data.scroll) : 0 };
}

export function readSavedCatalog(): SavedCatalog {
    try {
        return parseSavedCatalog(window.sessionStorage.getItem(KEY));
    } catch {
        return parseSavedCatalog(null);
    }
}

export function saveCatalog(saved: SavedCatalog) {
    try {
        window.sessionStorage.setItem(KEY, JSON.stringify(saved));
    } catch {
        // Sin almacenamiento la lista simplemente empieza de cero
    }
}
