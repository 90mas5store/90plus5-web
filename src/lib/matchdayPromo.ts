import { createAdminClient } from '@/lib/supabase/admin';
import { MATCH_PROMO_CODE } from '@/lib/config/share';
import type { LiveMatchData } from '@/hooks/useLiveMatches';

/** Promoción de partido que el cupón realmente aceptaría ahora mismo. */
export interface MatchPromo {
    code: string;
    discountPct: number;
    /** Equipos cuyas camisetas reciben el descuento. */
    teamIds: string[];
}

export interface MatchdayTeam {
    id: string;
    name: string;
    is_matchday_active?: boolean | null;
    matchday_opponent?: string | null;
    matchday_period?: string | null;
}

type PromoMatch = Pick<LiveMatchData, 'isManual' | 'isUpcoming' | 'isFinished' | 'eventTimestamp' | 'homeTeamId' | 'awayTeamId'>;

const MINUTE = 60_000;
/** Tope de un partido en vivo (prórroga y penales): si ESPN se cae, un dato viejo no deja el cupón encendido. */
const MAX_LIVE_MS = 240 * MINUTE;
/** Desde el inicio: quien aplicó el cupón durante el partido alcanza a terminar su compra tras el pitazo final. */
const ORDER_WINDOW_MS = 180 * MINUTE;

/** Partidos activados a mano en el admin (los que ESPN no trae), con su rival si está en el catálogo. */
function getManualTeamIds(teams: MatchdayTeam[]): string[] {
    const idByName = new Map(teams.map((team) => [team.name.toLowerCase().trim(), team.id]));
    return teams
        .filter((team) => team.is_matchday_active && !team.matchday_period?.toLowerCase().includes('final'))
        .flatMap((team) => [team.id, idByName.get(team.matchday_opponent?.toLowerCase().trim() ?? '')])
        .filter((id): id is string => Boolean(id));
}

/**
 * Equipos con cupón ahora mismo: los que ESPN muestra en vivo más los activados a mano.
 * `forOrder` suma los partidos recién terminados, para no quitar el descuento a media compra.
 */
export function getPlayingTeamIds(
    matches: PromoMatch[],
    teams: MatchdayTeam[],
    { now = Date.now(), forOrder = false }: { now?: number; forOrder?: boolean } = {}
): Set<string> {
    const ids = new Set(getManualTeamIds(teams));
    for (const match of matches) {
        if (match.isManual || match.isUpcoming || !match.eventTimestamp) continue;
        const elapsed = now - match.eventTimestamp;
        const isPlaying = match.isFinished ? forOrder && elapsed <= ORDER_WINDOW_MS : elapsed <= MAX_LIVE_MS;
        if (!isPlaying) continue;
        for (const id of [match.homeTeamId, match.awayTeamId]) if (id) ids.add(id);
    }
    return ids;
}

/** Devuelve la promo vigente o null si el cupón sería rechazado. */
export async function getActiveMatchPromo(
    matches: PromoMatch[],
    teams: MatchdayTeam[],
    now: Date = new Date()
): Promise<MatchPromo | null> {
    const playing = getPlayingTeamIds(matches, teams, { now: now.getTime() });
    if (playing.size === 0) return null;

    try {
        const { data: code } = await createAdminClient()
            .from('discount_codes')
            .select('code, discount_pct, team_ids, max_uses, used_count, expires_at')
            .eq('code', MATCH_PROMO_CODE)
            .eq('active', true)
            .maybeSingle();

        if (!code) return null;
        if (code.expires_at && new Date(code.expires_at) < now) return null;
        if (code.max_uses !== null && code.used_count >= code.max_uses) return null;

        const scope: string[] = code.team_ids ?? [];
        const teamIds = Array.from(playing).filter((id) => scope.length === 0 || scope.includes(id));
        if (teamIds.length === 0) return null;

        return { code: code.code, discountPct: Number(code.discount_pct), teamIds };
    } catch (error) {
        console.error('[matchdayPromo] No se pudo consultar el cupón:', error);
        return null;
    }
}
