import { describe, expect, it } from 'vitest';
import { INITIAL_ORDER_POLICY as policy } from '@/lib/config/orderPolicy';
import {
    INITIAL_HELP_CENTER,
    findUnknownVariables,
    flattenHelp,
    helpCenterSchema,
    resolveHelpTopics,
} from '@/lib/config/helpCenter';
import { INITIAL_STORE_IDENTITY, legalIdentityRows, storeIdentitySchema } from '@/lib/config/storeIdentity';

const payment = { cardEnabled: false, banks: ['Banco Uno'] };

describe('centro de ayuda', () => {
    it('los textos iniciales son válidos, no dejan variables a la vista ni llevan años o promesas prohibidas', () => {
        expect(helpCenterSchema.parse(INITIAL_HELP_CENTER)).toEqual(INITIAL_HELP_CENTER);
        expect(findUnknownVariables(INITIAL_HELP_CENTER)).toEqual([]);
        const text = JSON.stringify(flattenHelp(resolveHelpTopics(INITIAL_HELP_CENTER, { policy, payment })));
        expect(text).not.toMatch(/\{[a-z_]+\}|undefined|20\d\d|oficial|original|réplica/i);
    });

    it('detecta variables mal escritas y oculta temas sin preguntas', () => {
        const topic = (id: string, answer?: string) => ({ id, title: id, items: answer ? [{ question: '¿?', answer }] : [] });
        const center = { topics: [topic('a', 'Pagás {antisipo} y {ANTICIPO}'), topic('b')] };
        expect(findUnknownVariables(center)).toEqual(['antisipo']);
        expect(findUnknownVariables({ topics: [topic('a', '{constructor}')] })).toEqual(['constructor']);
        const resolved = resolveHelpTopics(center, { policy, payment });
        expect(resolved.map(({ id }) => id)).toEqual(['a']);
        expect(resolved[0].items[0].answer).toBe('Pagás {antisipo} y 50%');
    });

    it('rechaza preguntas vacías y temas repetidos', () => {
        const item = { question: 'x', answer: 'y' };
        expect(helpCenterSchema.safeParse({ topics: [{ id: 'a', title: 'A', items: [{ ...item, answer: ' ' }] }] }).success).toBe(false);
        expect(helpCenterSchema.safeParse({ topics: [{ id: 'a', title: 'A', items: [item] }, { id: 'a', title: 'B', items: [item] }] }).success).toBe(false);
    });
});

it('los datos legales solo se muestran si están completos, y el RTN se valida', () => {
    expect(legalIdentityRows(INITIAL_STORE_IDENTITY)).toEqual([]);
    const saved = storeIdentitySchema.parse({ ...INITIAL_STORE_IDENTITY, rtn: '0801-1990-123456' });
    expect(legalIdentityRows(saved)).toEqual([{ label: 'RTN', value: '08011990123456' }]);
    expect(storeIdentitySchema.safeParse({ ...INITIAL_STORE_IDENTITY, rtn: '123' }).success).toBe(false);
});
