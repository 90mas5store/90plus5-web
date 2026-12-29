import { describe, expect, it } from 'vitest';
import { dropRule, listRules, parseWords, putRule } from '@/components/admin/catalogo/search/wordRules';
import type { SearchSettingsConfig } from '@/lib/search/searchSettingsTypes';

const settings: SearchSettingsConfig = {
    aliases: [{ id: 'a', targetTeam: 'América', aliases: ['aguilas'], active: true }],
    synonyms: [{ id: 's', targetTerm: 'femenina', synonyms: ['dama'], active: true }],
    quickChips: [],
};

describe('reglas del buscador', () => {
    it('separa las palabras, sin repetidas ni de una letra', () => {
        expect(parseWords('dama, chica ,dama,\nx, ladies')).toEqual(['dama', 'chica', 'ladies']);
    });

    it('edita una regla sin tocar las otras', () => {
        const next = putRule(settings, 'synonyms', { id: 's', target: 'femenina', words: ['mujer'], active: false });
        expect(next.synonyms).toEqual([{ id: 's', targetTerm: 'femenina', synonyms: ['mujer'], active: false }]);
        expect(next.aliases).toBe(settings.aliases);
    });

    it('junta los apodos cuando el equipo ya tenía regla', () => {
        const next = putRule(settings, 'aliases', { id: 'nueva', target: 'america', words: ['azulcremas'], active: true });
        expect(listRules(next, 'aliases')).toEqual([{ id: 'a', target: 'América', words: ['aguilas', 'azulcremas'], active: true }]);
    });

    it('borra solo la regla elegida', () => {
        expect(dropRule(settings, 'aliases', 'a').aliases).toEqual([]);
        expect(dropRule(settings, 'aliases', 'otra').aliases).toHaveLength(1);
    });
});
