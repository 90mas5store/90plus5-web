import type { LiveMatchData } from '@/hooks/useLiveMatches';
import { translateTeamNameToSpanish, translateTeamShortName } from '@/lib/teamNames';

/** "34'", "Medio tiempo", "Hoy, 7:00 PM" */
export function matchStatusText(match: LiveMatchData): string {
    if (match.isUpcoming) {
        const time = match.startTime?.trim();
        if (!time || time === 'vs') return 'Hoy';
        return /^\d/.test(time) ? `Hoy, ${time}` : time;
    }
    if (match.isHalftime) return 'Medio tiempo';
    return match.displayClock || (match.minute ? `${match.minute}'` : 'En vivo');
}

/** Los dos equipos con su nombre en español. `id` solo viene si vendemos sus camisas. */
export function matchTeams(match: LiveMatchData) {
    const side = (name: string, dbName?: string | null, short?: string, id?: string | null) => ({
        id: id || null,
        name: translateTeamShortName(dbName || translateTeamNameToSpanish(name), short),
    });
    return {
        home: side(match.homeTeam, match.homeTeamDbName, match.homeShortTeam, match.homeTeamId),
        away: side(match.awayTeam, match.awayTeamDbName, match.awayShortTeam, match.awayTeamId),
    };
}

/** La promo, solo si el cupón descuenta las camisas de ese equipo. */
export function promoForTeam(match: LiveMatchData, teamId?: string | null) {
    return match.promo && teamId && match.promo.teamIds.includes(teamId) ? match.promo : null;
}
