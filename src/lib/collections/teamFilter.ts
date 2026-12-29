import type { Product } from '@/lib/types';

export interface CollectionTeam {
    name: string;
    logo?: string;
}

/** Con menos prendas que estas se ven todas de un vistazo. */
const MIN_PRODUCTS = 6;
/** Un equipo con una sola prenda no se filtra: ya se está viendo. */
const MIN_AVERAGE = 2;

export const teamOf = (product: Product) => product.equipo || product.brand_name || '';

/** Equipos por los que vale la pena filtrar una colección, o ninguno si el filtro solo estorba. */
export function getCollectionTeams(products: Product[]): CollectionTeam[] {
    const teams = new Map<string, CollectionTeam>();
    for (const product of products) {
        const name = teamOf(product);
        if (name && !teams.has(name)) teams.set(name, { name, logo: product.logoEquipo || product.brand_logo || undefined });
    }
    const useful = teams.size > 1 && products.length >= MIN_PRODUCTS && products.length / teams.size >= MIN_AVERAGE;
    return useful ? Array.from(teams.values()) : [];
}
