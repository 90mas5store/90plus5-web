import { describe, expect, it } from 'vitest';
import { getCollectionTeams } from '@/lib/collections/teamFilter';
import { capitalizeTitle } from '@/lib/text/titleCase';
import type { Product } from '@/lib/types';

const products = (teams: string[]) => teams.map((equipo, index) => ({ id: String(index), equipo }) as Product);

describe('getCollectionTeams', () => {
    it('no ofrece filtro cuando hay una prenda por equipo', () => {
        expect(getCollectionTeams(products(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I']))).toEqual([]);
    });

    it('no ofrece filtro con un solo equipo ni con pocas prendas', () => {
        expect(getCollectionTeams(products(Array(8).fill('A')))).toEqual([]);
        expect(getCollectionTeams(products(['A', 'A', 'B', 'B']))).toEqual([]);
    });

    it('lo ofrece cuando cada equipo tiene varias', () => {
        const teams = getCollectionTeams(products(['A', 'B', 'A', 'B', 'A', 'B']));
        expect(teams.map(({ name }) => name)).toEqual(['A', 'B']);
    });
});

describe('capitalizeTitle', () => {
    it('corrige un nombre en minúsculas y una frase', () => {
        expect(capitalizeTitle('champions league')).toBe('Champions League');
        expect(capitalizeTitle('no es solo futbol, es parte de vos')).toBe('No es solo futbol, es parte de vos');
    });

    it('respeta lo que ya tiene mayúsculas', () => {
        expect(capitalizeTitle('The Last dance')).toBe('The Last dance');
        expect(capitalizeTitle('MUNDIAL')).toBe('MUNDIAL');
    });
});
