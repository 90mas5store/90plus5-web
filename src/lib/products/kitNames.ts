/**
 * Norma de nombres de las equipaciones: Local, Visita y Alternativa.
 * `aliases` son las otras formas en que la gente las busca.
 */
const KITS = [
    { name: 'Local', pattern: /\b(?:1ra|1era|primera)\s+equipaci[oó]n\b/i, uses: /\blocal\b/i, aliases: 'local primera 1ra' },
    { name: 'Visita', pattern: /\b(?:2da|segunda)\s+equipaci[oó]n\b|\bvisitante\b/i, uses: /\bvisita\b/i, aliases: 'visita visitante segunda 2da' },
    { name: 'Alternativa', pattern: /\b(?:3ra|3era|3da|tercera)\s+equipaci[oó]n\b/i, uses: /\balternativa\b/i, aliases: 'alternativa tercera 3ra' },
] as const;

/** Otras formas de buscar esta equipación, para que renombrar un producto no lo esconda en el buscador. */
export function kitSearchAliases(name: string): string[] {
    return KITS.filter((kit) => kit.pattern.test(name) || kit.uses.test(name)).map((kit) => kit.aliases);
}

/** Nombre según la norma, o null si ya la cumple. No toca tenis ni cambia la dirección del producto. */
export function suggestProductName(
    name: string,
    { season, isShoe }: { season?: string | null; isShoe: boolean }
): string | null {
    if (isShoe) return null;

    let next = name;
    for (const kit of KITS) next = next.replace(kit.pattern, kit.name);
    next = next.replace(/\bfemenino\b/gi, 'Femenina');
    // La temporada ya se muestra aparte
    const seasonText = season?.trim();
    if (seasonText && next.endsWith(` ${seasonText}`)) next = next.slice(0, -seasonText.length);
    next = next.replace(/\s+/g, ' ').replace(/[\s|-]+$/, '').trim();

    return next && next !== name ? next : null;
}

/** Palabras que la tienda no puede afirmar de sus prendas. */
const FORBIDDEN_CLAIMS = /\b(?:oficial(?:es)?|original(?:es)?|aut[eé]ntic[oa]s?|licenciad[oa]s?|dri-?fit|heat\.?rdy)\b/i;

export const findForbiddenClaim = (text: string): string | null => text.match(FORBIDDEN_CLAIMS)?.[0] ?? null;
