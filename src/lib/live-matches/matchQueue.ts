import type { LiveMatchData } from '@/hooks/useLiveMatches';

export type MatchEntry = [id: string, match: LiveMatchData];

export const isLiveMatch = (match: LiveMatchData) => !match.isFinished && !match.isUpcoming;

const startOf = (match: LiveMatchData) =>
    match.eventTimestamp || (match.rawDate ? new Date(match.rawDate).getTime() : 0);

/** En juego primero y después los que faltan, del más próximo al más lejano. */
function compareMatches(a: LiveMatchData, b: LiveMatchData): number {
    if (isLiveMatch(a) !== isLiveMatch(b)) return isLiveMatch(a) ? -1 : 1;
    return startOf(a) - startOf(b);
}

/** Partidos por jugar o en juego, sin repetir (llegan una vez por equipo). */
export function sortMatches(matches: Record<string, LiveMatchData>): MatchEntry[] {
    const byFixture = new Map<string, MatchEntry>();
    for (const [id, match] of Object.entries(matches)) {
        if (match.isFinished) continue;
        const fixture = [match.homeTeam, match.awayTeam].map((team) => (team || '').toLowerCase().trim()).sort().join(' vs ');
        if (!byFixture.has(fixture)) byFixture.set(fixture, [id, match]);
    }
    return Array.from(byFixture.values()).sort(([, a], [, b]) => compareMatches(a, b));
}
