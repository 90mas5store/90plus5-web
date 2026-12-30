import type { Product } from '@/lib/types';
import type { SearchExecutionMeta } from '@/lib/search/searchEngine';

/** Listados del catálogo tal como quedaron al salir: con Atrás se vuelve al mismo lugar, con todo lo cargado. */
const KEY = '90plus5:catalog-lists';
/** Cuántos listados distintos se recuerdan en la pestaña (catálogo, un equipo, una búsqueda…) */
const MAX_LISTS = 5;
/** Pasado este tiempo se prefiere el listado nuevo del servidor */
const MAX_AGE_MS = 30 * 60 * 1000;

export interface SavedList {
    href: string;
    savedAt: number;
    scroll: number;
    firstPage: number;
    total: number;
    products: Product[];
    searchMeta?: SearchExecutionMeta;
}

function readAll(): SavedList[] {
    try {
        const lists: unknown = JSON.parse(window.sessionStorage.getItem(KEY) ?? '[]');
        return Array.isArray(lists) ? lists : [];
    } catch {
        return [];
    }
}

export function saveList(list: Omit<SavedList, 'savedAt'>): void {
    const others = readAll().filter(({ href }) => href !== list.href);
    try {
        window.sessionStorage.setItem(KEY, JSON.stringify([{ ...list, savedAt: Date.now() }, ...others].slice(0, MAX_LISTS)));
    } catch {
        // Sin almacenamiento, el listado simplemente empieza desde el principio
    }
}

export function readList(href: string): SavedList | null {
    const list = readAll().find((saved) => saved?.href === href);
    if (!list || !Array.isArray(list.products) || !list.products.length) return null;
    return Date.now() - list.savedAt < MAX_AGE_MS ? list : null;
}
