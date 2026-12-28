import type { Product } from '@/lib/types';

const ownerOf = (product: Product) => product.team_id || product.brand_name || product.equipo || product.id;

/**
 * Elige camisas alternando equipos, en el orden en que llegan: primero una de cada equipo, después la segunda.
 * `skip` evita repetir en un grupo lo que ya salió en otro.
 */
export function pickVaried(products: Product[], limit: number, maxPerTeam = 2, skip: ReadonlySet<string> = new Set()): Product[] {
    const byTeam = new Map<string, Product[]>();
    for (const product of products) {
        if (skip.has(product.id)) continue;
        const list = byTeam.get(ownerOf(product)) ?? [];
        if (list.length < maxPerTeam) byTeam.set(ownerOf(product), [...list, product]);
    }
    const teams = Array.from(byTeam.values());
    return Array.from({ length: maxPerTeam }, (_, round) => teams.flatMap((list) => list[round] ?? [])).flat().slice(0, limit);
}
