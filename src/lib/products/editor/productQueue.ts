/** Orden en que se ven los productos en la lista, para pasar de uno a otro sin volver a ella. */
const KEY = '90plus5:admin-product-queue';

export function saveProductQueue(ids: string[]) {
    try {
        window.sessionStorage.setItem(KEY, JSON.stringify(ids));
    } catch {
        // Sin almacenamiento solo se pierden «anterior» y «siguiente»
    }
}

function readQueue(): string[] {
    try {
        const ids: unknown = JSON.parse(window.sessionStorage.getItem(KEY) ?? '[]');
        return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : [];
    } catch {
        return [];
    }
}

export interface QueuePlace {
    previous: string | null;
    next: string | null;
    position: number;
    total: number;
}

/** Null cuando no se llegó desde la lista. */
export function placeInQueue(id: string, ids: string[] = readQueue()): QueuePlace | null {
    const index = ids.indexOf(id);
    if (index < 0 || ids.length < 2) return null;
    return { previous: ids[index - 1] ?? null, next: ids[index + 1] ?? null, position: index + 1, total: ids.length };
}
