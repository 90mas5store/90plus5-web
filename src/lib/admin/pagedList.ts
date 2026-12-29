export const ADMIN_PAGE_SIZE = 20;

export const plainText = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** Filas de `items` que contienen todas las palabras buscadas, sin importar tildes ni mayúsculas. */
export function matchText<T>(items: T[], query: string, textOf: (item: T) => (string | null | undefined)[]): T[] {
    const words = plainText(query).split(/\s+/).filter(Boolean);
    if (words.length === 0) return items;
    return items.filter((item) => {
        const text = plainText(textOf(item).filter(Boolean).join(' '));
        return words.every((word) => text.includes(word));
    });
}

/** Una página de la lista ya filtrada. Si el filtro la acortó, cae en la última que exista. */
export function pageOf<T>(items: T[], page: number, size = ADMIN_PAGE_SIZE) {
    const totalPages = Math.max(1, Math.ceil(items.length / size));
    const current = Math.min(Math.max(1, page), totalPages);
    return { rows: items.slice((current - 1) * size, current * size), page: current, totalPages, totalCount: items.length };
}
