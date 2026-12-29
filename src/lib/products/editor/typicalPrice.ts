/** Precio y costo con los que se vende hoy cada versión, para no escribirlos a mano en cada producto nuevo. */
export interface PricedVersion {
    version: string;
    categoryId: string | null;
    price: number;
    cost: number | null;
}

function mostCommon(values: number[]): number {
    const counts = new Map<number, number>();
    let best = 0;
    for (const value of values) {
        if (!(value > 0)) continue;
        const count = (counts.get(value) ?? 0) + 1;
        counts.set(value, count);
        if (count > (counts.get(best) ?? 0)) best = value;
    }
    return best;
}

/** El más repetido en la misma categoría o, si no hay, en toda la tienda. Cero cuando no hay de dónde sacarlo. */
export function typicalPrice(prices: PricedVersion[], version: string, categoryId: string): { price: number; cost: number } {
    const sameVersion = prices.filter((p) => p.version === version);
    const sameCategory = sameVersion.filter((p) => categoryId && p.categoryId === categoryId);
    const pool = sameCategory.length > 0 ? sameCategory : sameVersion;
    return { price: mostCommon(pool.map((p) => p.price)), cost: mostCommon(pool.map((p) => p.cost ?? 0)) };
}
