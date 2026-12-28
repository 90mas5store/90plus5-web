import { expect, it } from 'vitest';
import type { LiveMatchData } from '@/hooks/useLiveMatches';
import { sortMatches } from '@/lib/live-matches/matchQueue';

const match = (homeTeam: string, extra: Partial<LiveMatchData> = {}): LiveMatchData => ({
    homeTeam, awayTeam: 'Rival', homeScore: 0, awayScore: 0, minute: null, isHome: true, ...extra,
});

it('muestra primero lo que se juega, después lo que falta y al final lo terminado', () => {
    const sorted = sortMatches({
        fin: match('Fin', { isFinished: true }),
        tarde: match('Tarde', { isUpcoming: true, eventTimestamp: 200 }),
        pronto: match('Pronto', { isUpcoming: true, eventTimestamp: 100 }),
        min80: match('Ochenta', { minute: 80 }),
        min10: match('Diez', { minute: 10 }),
    });
    expect(sorted.map(([id]) => id)).toEqual(['min10', 'min80', 'pronto', 'tarde', 'fin']);
});

it('no repite un partido cuando los dos equipos están en la tienda', () => {
    const clasico = match('Real Madrid', { awayTeam: 'Barcelona' });
    expect(sortMatches({ madrid: clasico, barca: { ...clasico } })).toHaveLength(1);
});
