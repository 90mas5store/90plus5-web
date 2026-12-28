import { COLOR_WORDS } from '@/lib/config/colors';
import { normalizeSearchText, tokenizeDocument } from './textUtils';

const GROUP_BY_WORD = new Map<string, string[]>(
    COLOR_WORDS.flatMap((group) => {
        const words = group.map(normalizeSearchText);
        return words.map((word) => [word, words] as [string, string[]]);
    })
);

/** ¿La palabra (ya normalizada) nombra un color? Entonces no se corrige ni se adivina. */
export const isColorWord = (token: string) => GROUP_BY_WORD.has(token);

/** Formas con que un cliente puede pedir el color cargado en un producto. */
export function colorSearchWords(colorName?: string | null): string[] {
    return tokenizeDocument(colorName).flatMap((word) => GROUP_BY_WORD.get(word) ?? [word]);
}
