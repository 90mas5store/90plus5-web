import type { SupabaseClient } from '@supabase/supabase-js';
import type { SupabaseRawProduct } from '@/lib/types';
import { isShoeProduct } from '@/lib/utils/shoeSizes';

/** Cuántos relacionados se muestran y cuántos puede aportar un mismo equipo. */
export const RELATED_LIMITS = {
    total: 8,
    sameTeam: 4,
    perOtherTeam: 2,
} as const;

/**
 * Peso de cada coincidencia. El equipo supera a la suma de todo lo demás, y la liga
 * propia del equipo vale más que coincidir en un torneo (Champions, Mundial…).
 */
const WEIGHTS = {
    team: 200,
    homeLeague: 40,
    gender: 25,
    season: 20,
    tournament: 20,
    category: 15,
    brand: 5,
    /** En tenis no hay equipo ni liga: manda la marca. */
    shoeBrand: 60,
    featured: 1,
} as const;

type One<T> = T | T[] | null | undefined;

export interface RelatedCandidate {
    id: string;
    name: string;
    team_id: string | null;
    league_id: string | null;
    category_id: string | null;
    brand_id: string | null;
    season: string | null;
    gender: string | null;
    featured: boolean | null;
    teams?: One<{ league_id: string | null }>;
    categories?: One<{ name: string; slug: string | null }>;
    product_leagues?: { league_id: string }[] | null;
}

const one = <T>(value: One<T>): T | null => (Array.isArray(value) ? value[0] ?? null : value ?? null);
const same = (a: string | null | undefined, b: string | null | undefined) => Boolean(a) && a === b;

const homeLeague = (p: RelatedCandidate) => one(p.teams)?.league_id ?? p.league_id;
const leaguesOf = (p: RelatedCandidate) =>
    new Set([homeLeague(p), p.league_id, ...(p.product_leagues ?? []).map((l) => l.league_id)].filter(Boolean));

const isShoe = (p: RelatedCandidate) => {
    const category = one(p.categories);
    return isShoeProduct({ categoryName: category?.name, categorySlug: category?.slug, productName: p.name });
};

/** Puntaje de parecido; 0 si no comparten equipo, liga ni categoría (temporada sola no alcanza). */
export function scoreRelated(current: RelatedCandidate, candidate: RelatedCandidate): number {
    const shoe = isShoe(current);
    if (shoe !== isShoe(candidate)) return 0;

    let score = 0;
    if (same(current.team_id, candidate.team_id)) score += WEIGHTS.team;
    if (same(homeLeague(current), homeLeague(candidate))) {
        score += WEIGHTS.homeLeague;
    } else {
        const currentLeagues = leaguesOf(current);
        if (Array.from(leaguesOf(candidate)).some((id) => currentLeagues.has(id))) score += WEIGHTS.tournament;
    }
    if (same(current.category_id, candidate.category_id)) score += WEIGHTS.category;
    if (score === 0) return 0;

    if (same(current.gender, candidate.gender)) score += WEIGHTS.gender;
    if (same(current.season, candidate.season)) score += WEIGHTS.season;
    if (same(current.brand_id, candidate.brand_id)) score += shoe ? WEIGHTS.shoeBrand : WEIGHTS.brand;
    if (candidate.featured) score += WEIGHTS.featured;
    return score;
}

/** Ids ordenados por parecido: primero el mismo equipo y luego la liga, sin que un solo club llene todo. */
export function rankRelatedProducts(
    current: RelatedCandidate,
    candidates: RelatedCandidate[],
    excludeIds: string[] = []
): string[] {
    const excluded = new Set([current.id, ...excludeIds]);
    const ranked = candidates
        .filter((c) => !excluded.has(c.id))
        .map((c) => ({ product: c, score: scoreRelated(current, c) }))
        .filter((r) => r.score > 0)
        .sort((a, b) => b.score - a.score);

    const picked: typeof ranked = [];
    const overflow: typeof ranked = [];
    const perTeam = new Map<string, number>();

    for (const item of ranked) {
        const team = item.product.team_id;
        const used = team ? perTeam.get(team) ?? 0 : 0;
        const max = same(team, current.team_id) ? RELATED_LIMITS.sameTeam : RELATED_LIMITS.perOtherTeam;
        if (team && used >= max) {
            overflow.push(item);
            continue;
        }
        if (team) perTeam.set(team, used + 1);
        picked.push(item);
    }

    // Si faltan opciones, se completa con lo que quedó afuera por el tope de equipo.
    return [...picked, ...overflow]
        .slice(0, RELATED_LIMITS.total)
        .sort((a, b) => b.score - a.score)
        .map((r) => r.product.id);
}

/** Productos relacionados listos para la tarjeta, en orden de parecido. */
export async function fetchRelatedProducts(
    supabase: SupabaseClient,
    productId: string,
    excludeIds: string[] = []
): Promise<SupabaseRawProduct[]> {
    // 1. Datos mínimos de todo el catálogo activo para comparar
    const { data: rows, error } = await supabase
        .from('products')
        .select(
            'id, name, team_id, league_id, category_id, brand_id, season, gender, featured, teams (league_id), categories (name, slug), product_leagues (league_id)'
        )
        .eq('active', true)
        .is('deleted_at', null)
        .order('created_at', { ascending: false });

    if (error) {
        console.error('[relatedProducts] No se pudo leer el catálogo:', error.message);
        return [];
    }

    const catalog = (rows ?? []) as unknown as RelatedCandidate[];
    const current = catalog.find((p) => p.id === productId);
    if (!current) return [];

    const ids = rankRelatedProducts(current, catalog, excludeIds);
    if (ids.length === 0) return [];

    // 2. Datos completos solo de los elegidos
    const { data } = await supabase
        .from('products')
        .select(`
            id, name, slug, image_url, featured, allows_customization, season, gender,
            team_id, category_id, league_id, brand_id,
            teams (name, logo_url),
            brands (name, slug, logo_url),
            product_variants (version, price, active, original_price, active_original_price)
        `)
        .in('id', ids);

    const byId = new Map(((data ?? []) as unknown as SupabaseRawProduct[]).map((p) => [p.id, p]));
    return ids.map((id) => byId.get(id)).filter((p): p is SupabaseRawProduct => Boolean(p));
}
