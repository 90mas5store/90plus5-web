import type { SupabaseClient } from '@supabase/supabase-js';
import { MATCH_PROMO_CODE } from '@/lib/config/share';
import { getLiveMatches } from '@/lib/live-matches/getLiveMatches';
import { fetchTeamsFromSupabase } from '@/lib/live-matches/teamMatcher';
import { getPlayingTeamIds } from '@/lib/matchdayPromo';
import { OrderItemsError, type OrderProductScope } from './priceOrderItems';

export interface ResolvedDiscount {
    codeId: string | null;
    pct: number;
    amount: number;
    eligibleSubtotal: number;
    scopeDescription: string;
}

interface DiscountInput {
    code?: string | null;
    email: string;
    items: Array<{ product_id: string; quantity: number; unit_price: number }>;
    products: OrderProductScope[];
    /** Al crear el pedido: si el cupón ya no vale se rechaza, nunca se cobra de más en silencio. */
    forOrder?: boolean;
}

const NO_DISCOUNT: ResolvedDiscount = { codeId: null, pct: 0, amount: 0, eligibleSubtotal: 0, scopeDescription: '' };

/** Única regla de cupones: la usan la validación del checkout y todas las rutas que crean pedidos. */
export async function resolveDiscount(supabase: SupabaseClient, input: DiscountInput): Promise<ResolvedDiscount> {
    const { items, products, forOrder = false } = input;
    const code = input.code?.toUpperCase().trim();
    if (!code) return NO_DISCOUNT;

    const reject = (message: string) =>
        new OrderItemsError(forOrder ? `${message}. Quitá el cupón para continuar.` : `${message}.`);

    const { data: dc, error } = await supabase
        .from('discount_codes')
        .select('*')
        .eq('code', code)
        .eq('active', true)
        .maybeSingle();
    if (error) throw new Error(`Error consultando el cupón: ${error.message}`);
    if (!dc) throw reject('Código de descuento inválido o inactivo');
    if (dc.expires_at && new Date(dc.expires_at) < new Date()) throw reject('Este código de descuento ha expirado');
    if (dc.max_uses !== null && dc.used_count >= dc.max_uses) throw reject('Este código ha alcanzado su límite de usos');

    const { data: used, error: usedError } = await supabase
        .from('discount_code_usage')
        .select('id')
        .eq('code_id', dc.id)
        .eq('customer_email', input.email.toLowerCase().trim())
        .limit(1)
        .maybeSingle();
    if (usedError) throw new Error(`Error consultando el uso del cupón: ${usedError.message}`);
    if (used) throw reject('Ya has utilizado este código de descuento');

    // El cupón de partido se enciende y se apaga solo, según los partidos en vivo
    let playing: Set<string> | null = null;
    if (code === MATCH_PROMO_CODE) {
        const [matches, teams] = await Promise.all([getLiveMatches(), fetchTeamsFromSupabase()]);
        playing = getPlayingTeamIds(Object.values(matches), teams, { forOrder });
        if (playing.size === 0) throw reject(`El cupón ${code} solo vale mientras un equipo de la tienda está jugando`);
    }

    const { data: productLeagues, error: leaguesError } = await supabase
        .from('product_leagues')
        .select('product_id, league_id')
        .in('product_id', products.map((p) => p.id));
    if (leaguesError) throw new Error(`Error consultando las ligas: ${leaguesError.message}`);

    const categoryScope: string[] = dc.category_ids ?? [];
    const leagueScope: string[] = dc.league_ids ?? [];
    const teamScope: string[] = dc.team_ids ?? [];

    const eligible = new Set(
        products
            .filter((product) => {
                const leagues = (productLeagues ?? []).filter((l) => l.product_id === product.id);
                return (
                    (categoryScope.length === 0 || categoryScope.includes(product.category_id)) &&
                    (leagueScope.length === 0 || leagues.some((l) => leagueScope.includes(l.league_id))) &&
                    (teamScope.length === 0 || teamScope.includes(product.team_id)) &&
                    (!playing || playing.has(product.team_id))
                );
            })
            .map((product) => product.id)
    );
    const eligibleSubtotal = items
        .filter((item) => eligible.has(item.product_id))
        .reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
    const amount = Math.round(eligibleSubtotal * dc.discount_pct) / 100;

    if (amount <= 0) {
        throw reject(
            playing
                ? `El cupón ${code} solo aplica a camisetas de los equipos que están jugando ahora`
                : 'Este código no aplica a los productos en tu carrito'
        );
    }

    const scope = [
        playing && 'Equipos jugando ahora',
        categoryScope.length > 0 && `${categoryScope.length} categoría(s)`,
        leagueScope.length > 0 && `${leagueScope.length} liga(s)`,
        teamScope.length > 0 && `${teamScope.length} equipo(s)`,
    ].filter(Boolean);

    return {
        codeId: dc.id,
        pct: dc.discount_pct,
        amount,
        eligibleSubtotal,
        scopeDescription: scope.join(' · ') || 'Todos los productos',
    };
}
