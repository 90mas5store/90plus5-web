import { z } from 'zod';

export const CATALOG_RANKING_KEY = 'catalog_ranking';

/** `priorityTeamIds: null` = el admin no ha elegido: se usan los equipos del país de la tienda. */
export const catalogRankingSchema = z.object({
    priorityTeamIds: z.array(z.string().uuid()).max(30, 'Elegí hasta 30 equipos').nullable(),
});
export type CatalogRankingSettings = z.infer<typeof catalogRankingSchema>;

export const INITIAL_CATALOG_RANKING: CatalogRankingSettings = { priorityTeamIds: null };

/** Peso de cada señal en el orden "Relevancia" y período de vistas que se considera. */
export const RANKING_WEIGHTS = { sales: 0.5, views: 0.3, priority: 0.2 } as const;
export const RANKING_VIEWS_DAYS = 90;
/** Cuántos productos seguidos se evita repetir equipo, y hasta dónde se busca un reemplazo. */
const TEAM_GAP = 2;
const LOOKAHEAD = 15;

export interface RankableProduct {
    id: string;
    slug: string | null;
    team_id: string | null;
    season: string | null;
    created_at: string | null;
}

interface RankingSignals {
    /** Unidades vendidas por id de producto. */
    sales: Map<string, number>;
    /** Sesiones que vieron la ficha, por slug. */
    views: Map<string, number>;
    priorityTeamIds: Set<string>;
}

/** Ids ordenados por ventas, vistas y equipos prioritarios, sin repetir equipo seguido. */
export function rankProducts(products: RankableProduct[], { sales, views, priorityTeamIds }: RankingSignals): string[] {
    const maxSales = Math.max(1, ...sales.values());
    const maxViews = Math.max(1, ...views.values());
    // La raíz evita que un solo éxito deje a todos los demás en cero
    const share = (value: number, max: number) => Math.sqrt(value / max);

    const pending = products
        .map((product) => ({
            product,
            score:
                RANKING_WEIGHTS.sales * share(sales.get(product.id) ?? 0, maxSales) +
                RANKING_WEIGHTS.views * share(views.get(product.slug ?? '') ?? 0, maxViews) +
                (product.team_id && priorityTeamIds.has(product.team_id) ? RANKING_WEIGHTS.priority : 0),
        }))
        .sort(
            (a, b) =>
                b.score - a.score ||
                (b.product.season ?? '').localeCompare(a.product.season ?? '') ||
                (b.product.created_at ?? '').localeCompare(a.product.created_at ?? '') ||
                a.product.id.localeCompare(b.product.id)
        )
        .map(({ product }) => product);

    const ranked: RankableProduct[] = [];
    while (pending.length > 0) {
        const recent = ranked.slice(-TEAM_GAP).map((p) => p.team_id);
        const next = pending.slice(0, LOOKAHEAD).findIndex((p) => !p.team_id || !recent.includes(p.team_id));
        ranked.push(...pending.splice(Math.max(0, next), 1));
    }
    return ranked.map((p) => p.id);
}
