import type { SearchSettingsConfig } from '@/lib/search/searchSettingsTypes';
import { normalizeSearchText } from '@/lib/search/textUtils';

export type WordRuleKind = 'aliases' | 'synonyms';

/** Apodos de un equipo o palabras parecidas: para el admin se editan igual. */
export interface WordRule {
    id: string;
    target: string;
    words: string[];
    active: boolean;
}

const MIN_WORD = 2;

export const parseWords = (text: string) => [
    ...new Set(
        text
            .split(/[,\n]/)
            .map((word) => word.trim())
            .filter((word) => word.length >= MIN_WORD)
    ),
];

export function listRules(settings: SearchSettingsConfig, kind: WordRuleKind): WordRule[] {
    return kind === 'aliases'
        ? settings.aliases.map(({ id, targetTeam, aliases, active }) => ({ id, target: targetTeam, words: aliases, active }))
        : settings.synonyms.map(({ id, targetTerm, synonyms, active }) => ({ id, target: targetTerm, words: synonyms, active }));
}

function withRules(settings: SearchSettingsConfig, kind: WordRuleKind, rules: WordRule[]): SearchSettingsConfig {
    return kind === 'aliases'
        ? { ...settings, aliases: rules.map(({ id, target, words, active }) => ({ id, targetTeam: target, aliases: words, active })) }
        : { ...settings, synonyms: rules.map(({ id, target, words, active }) => ({ id, targetTerm: target, synonyms: words, active })) };
}

/** Guarda la regla. Si ya había otra para lo mismo, junta las palabras en una sola. */
export function putRule(settings: SearchSettingsConfig, kind: WordRuleKind, rule: WordRule): SearchSettingsConfig {
    const rules = listRules(settings, kind);
    const same = rules.find(({ id, target }) => id !== rule.id && normalizeSearchText(target) === normalizeSearchText(rule.target));
    if (same) {
        const merged = { ...same, active: rule.active, words: [...new Set([...same.words, ...rule.words])] };
        return withRules(settings, kind, rules.filter(({ id }) => id !== rule.id).map((item) => (item.id === same.id ? merged : item)));
    }
    const exists = rules.some(({ id }) => id === rule.id);
    return withRules(settings, kind, exists ? rules.map((item) => (item.id === rule.id ? rule : item)) : [rule, ...rules]);
}

export const dropRule = (settings: SearchSettingsConfig, kind: WordRuleKind, id: string) =>
    withRules(settings, kind, listRules(settings, kind).filter((rule) => rule.id !== id));
