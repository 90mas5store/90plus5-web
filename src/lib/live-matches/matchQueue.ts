import type { LiveMatchData } from '@/hooks/useLiveMatches';

export type MatchEntry = [id: string, match: LiveMatchData];

export const isLiveMatch = (match: LiveMatchData) => !match.isFinished && !match.isUpcoming;

const startOf = (match: LiveMatchData) =>
    match.eventTimestamp || (match.rawDate ? new Date(match.rawDate).getTime() : 0);

function minuteOf({ minute, isHalftime, displayClock }: LiveMatchData): number {
    if (minute != null && !isNaN(minute)) return minute;
    if (isHalftime) return 45;
    return parseInt(displayClock ?? '', 10) || 0;
}

/** En juego, después los que faltan y al final los terminados. */
const stage = (match: LiveMatchData) => (isLiveMatch(match) ? 0 : match.isUpcoming ? 1 : 2);

function compareMatches(a: LiveMatchData, b: LiveMatchData): number {
    if (stage(a) !== stage(b)) return stage(a) - stage(b);
    if (isLiveMatch(a)) return minuteOf(a) - minuteOf(b);
    const [startA, startB] = [startOf(a), startOf(b)];
    if (!startA || !startB) return 0;
    return a.isUpcoming ? startA - startB : startB - startA;
}

/** Partidos sin repetir (llegan una vez por equipo) y en el orden en que interesan. */
export function sortMatches(matches: Record<string, LiveMatchData>): MatchEntry[] {
    const byFixture = new Map<string, MatchEntry>();
    for (const [id, match] of Object.entries(matches)) {
        const fixture = [match.homeTeam, match.awayTeam].map((team) => (team || '').toLowerCase().trim()).sort().join(' vs ');
        if (!byFixture.has(fixture)) byFixture.set(fixture, [id, match]);
    }
    return Array.from(byFixture.values()).sort(([, a], [, b]) => compareMatches(a, b));
}
