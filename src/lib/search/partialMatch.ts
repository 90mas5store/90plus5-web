import type { SearchExecutionMeta } from './searchEngine';
import { isColorWord } from './colors';

/** Qué parte de la búsqueda no se encontró, dicho sin afirmar que la prenda no existe. */
export function partialMatchMessage(meta: SearchExecutionMeta | undefined, query: string): string {
    const missing = meta?.unmatchedCatalogTokens ?? [];
    if (missing.length === 0) return `No encontramos «${query}» tal cual. Estos son los modelos más parecidos.`;
    const term = `«${missing.join(' ')}»`;
    return missing.every(isColorWord)
        ? `No encontramos ${term} como color de estos modelos. Mirá las fotos o preguntanos.`
        : `No encontramos modelos que combinen con ${term}. Estos son los más parecidos.`;
}
