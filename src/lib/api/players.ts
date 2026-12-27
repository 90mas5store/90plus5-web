import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '../supabase/client';
import { matchPlayers } from '../search/playerMatch';
import { getCached, SearchablePlayer } from './cache';

export type { SearchablePlayer };

type EmbeddedPlayer = { id: string; name: string; number: number | null; active?: boolean };
type ProductPlayerRow = {
    product_id: string;
    sort_order?: number | null;
    players: EmbeddedPlayer | EmbeddedPlayer[] | null;
};

type SearchIndexRow = ProductPlayerRow & {
    products:
        | { active: boolean; allows_customization: boolean | null }
        | { active: boolean; allows_customization: boolean | null }[]
        | null;
};

const firstOf = <T,>(v: T | T[] | null | undefined): T | null =>
    Array.isArray(v) ? v[0] ?? null : v ?? null;

export async function getPlayersByTeam(teamId: string, client: SupabaseClient = supabase) {
    const { data, error } = await client
        .from('players')
        .select('id, name, number')
        .eq('team_id', teamId)
        .eq('active', true)
        .order('number');

    if (error) {
        console.error('Error fetching players:', error);
        throw error;
    }

    return data ?? [];
}

/** 👕 Jugadores listados en una camisa específica (product_players) */
export async function getPlayersByProduct(
    productId: string,
    client: SupabaseClient = supabase
): Promise<{ id: string; name: string; number: number | null }[]> {
    const { data, error } = await client
        .from('product_players')
        .select('product_id, sort_order, players!inner(id, name, number, active)')
        .eq('product_id', productId)
        .eq('players.active', true);

    if (error) {
        console.error('Error fetching product players:', error);
        throw error;
    }

    return ((data ?? []) as ProductPlayerRow[])
        .map((row) => firstOf(row.players))
        .filter((p): p is EmbeddedPlayer => !!p)
        .map((p) => ({ id: p.id, name: p.name, number: p.number }))
        .sort((a, b) => (a.number ?? 999) - (b.number ?? 999));
}

async function fetchSearchablePlayers(): Promise<SearchablePlayer[]> {
    const PAGE = 1000;
    const rows: SearchIndexRow[] = [];

    for (let from = 0; ; from += PAGE) {
        const { data, error } = await supabase
            .from('product_players')
            .select(
                'product_id, players!inner(id, name, number, active), products!inner(active, allows_customization)'
            )
            .eq('players.active', true)
            .eq('products.active', true)
            .range(from, from + PAGE - 1);

        if (error) {
            console.error('Error fetching searchable players:', error);
            throw error;
        }
        rows.push(...((data ?? []) as unknown as SearchIndexRow[]));
        if (!data || data.length < PAGE) break;
    }

    const byPlayer = new Map<string, SearchablePlayer>();
    rows.forEach((row) => {
        const p = firstOf(row.players);
        const prod = firstOf(row.products);
        if (!p || !prod || prod.allows_customization === false) return;
        const entry = byPlayer.get(p.id) ?? {
            id: p.id,
            name: p.name,
            number: p.number != null ? String(p.number) : '',
            productIds: [],
        };
        if (!entry.productIds.includes(row.product_id)) entry.productIds.push(row.product_id);
        byPlayer.set(p.id, entry);
    });

    return Array.from(byPlayer.values());
}

/** 🔎 Índice de jugadores → camisas (cacheado igual que el catálogo) */
export async function getSearchablePlayers(): Promise<SearchablePlayer[]> {
    return getCached<SearchablePlayer[]>('players_index', fetchSearchablePlayers);
}

/** Busca jugadores por nombre (y dorsal opcional) y devuelve las camisas donde están listados */
export async function findPlayersForSearch(
    term: string,
    limit = 3
): Promise<SearchablePlayer[]> {
    try {
        const players = await getSearchablePlayers();
        return matchPlayers(players, term, limit);
    } catch (err) {
        console.warn('Player search exception:', err);
        return [];
    }
}
