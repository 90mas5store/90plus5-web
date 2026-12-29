import { describe, expect, it } from 'vitest';
import { matchText, pageOf } from '@/lib/admin/pagedList';

const teams = Array.from({ length: 45 }, (_, i) => ({ name: `Equipo ${i + 1}`, country: i === 44 ? 'México' : null }));

describe('listas del admin', () => {
    it('busca en toda la lista, no solo en la página que se ve', () => {
        const found = matchText(teams, 'equipo 45', (team) => [team.name, team.country]);
        expect(pageOf(found, 1).rows).toEqual([teams[44]]);
    });

    it('no distingue tildes ni mayúsculas y cruza campos', () => {
        expect(matchText(teams, 'MEXICO equipo', (team) => [team.name, team.country])).toEqual([teams[44]]);
    });

    it('parte la lista y no deja una página que ya no existe', () => {
        expect(pageOf(teams, 3)).toMatchObject({ page: 3, totalPages: 3, totalCount: 45 });
        expect(pageOf(teams, 3).rows).toHaveLength(5);
        expect(pageOf(teams.slice(0, 10), 3)).toMatchObject({ page: 1, totalPages: 1 });
        expect(pageOf([], 1)).toMatchObject({ rows: [], page: 1, totalPages: 1 });
    });
});
