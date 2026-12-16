/**
 * URLs limpias del catálogo (única fuente de verdad).
 *
 *   /camisetas/real-madrid      ← equipo
 *   /marcas/adidas              ← marca
 *   /ligas/premier-league       ← liga
 *   /categorias/tenis           ← categoría
 *   /catalogo?…                 ← catálogo general, búsquedas y combinaciones extra
 *
 * Un filtro "principal" (el primero presente según PRIMARY_ORDER) va en la ruta;
 * el resto de filtros siguen como query string. Lo usan: el hook de URL del catálogo,
 * los links internos, la redirección 301 del middleware, el canonical y el sitemap.
 */

export type CatalogPrimaryKey = 'equipo' | 'marca' | 'liga' | 'categoria';

/** Prefijo de ruta de cada tipo de página. */
export const CATALOG_ROUTE_PREFIX: Record<CatalogPrimaryKey, string> = {
    equipo: 'camisetas',
    marca: 'marcas',
    liga: 'ligas',
    categoria: 'categorias',
};

/** Prioridad para decidir qué filtro va en la ruta cuando hay varios. */
const PRIMARY_ORDER: CatalogPrimaryKey[] = ['equipo', 'marca', 'liga', 'categoria'];

/** Ruta base del catálogo general. */
export const CATALOG_BASE_PATH = '/catalogo';

/** Filtros secundarios, en el orden en que se escriben en la query string. */
const SECONDARY_KEYS = ['query', 'temporada', 'genero', 'precio', 'talla', 'version', 'orden'] as const;
type SecondaryKey = (typeof SECONDARY_KEYS)[number];

export type CatalogUrlValues = Partial<Record<CatalogPrimaryKey | SecondaryKey, string | null | undefined>>;

/** Alias aceptados en URLs viejas o externas (?team=, ?league=, ?q=…). */
export const CATALOG_PARAM_ALIASES: Record<CatalogPrimaryKey | SecondaryKey, string[]> = {
    equipo: ['equipo', 'team'],
    marca: ['marca', 'brand'],
    liga: ['liga', 'league'],
    categoria: ['categoria', 'category'],
    query: ['query', 'q'],
    temporada: ['temporada', 'season'],
    genero: ['genero', 'gender'],
    precio: ['precio', 'price'],
    talla: ['talla', 'size'],
    version: ['version'],
    orden: ['orden', 'sortBy', 'sort'],
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Solo slugs "limpios" pueden ir en la ruta (un UUID o un nombre con espacios queda en la query). */
const PATH_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isPathSlug(value: string | null | undefined): value is string {
    return Boolean(value) && !UUID_PATTERN.test(value as string) && PATH_SLUG_PATTERN.test(value as string);
}

/** Lee los valores del catálogo desde URLSearchParams (acepta alias). */
export function readCatalogParams(params: URLSearchParams): CatalogUrlValues {
    const values: CatalogUrlValues = {};
    (Object.keys(CATALOG_PARAM_ALIASES) as (keyof typeof CATALOG_PARAM_ALIASES)[]).forEach((key) => {
        for (const alias of CATALOG_PARAM_ALIASES[key]) {
            const v = params.get(alias);
            if (v) {
                values[key] = v;
                break;
            }
        }
    });
    return values;
}

/** Interpreta una ruta limpia: "/camisetas/real-madrid" → { equipo: "real-madrid" }. */
export function parseCatalogPath(pathname: string | null | undefined): CatalogUrlValues {
    if (!pathname) return {};
    const [, prefix, slug, extra] = pathname.split('/');
    if (!prefix || !slug || extra !== undefined) return {};
    const key = (Object.keys(CATALOG_ROUTE_PREFIX) as CatalogPrimaryKey[]).find(
        (k) => CATALOG_ROUTE_PREFIX[k] === prefix
    );
    return key ? { [key]: decodeURIComponent(slug) } : {};
}

/** Ruta limpia de una página (sin query). */
export function catalogPathFor(key: CatalogPrimaryKey, slug: string): string {
    return `/${CATALOG_ROUTE_PREFIX[key]}/${encodeURIComponent(slug)}`;
}

/**
 * Construye el href canónico para un estado de filtros: el filtro principal va
 * en la ruta y el resto en la query string.
 */
export function buildCatalogHref(values: CatalogUrlValues): string {
    const primaryKey = PRIMARY_ORDER.find((k) => isPathSlug(values[k]));
    const params = new URLSearchParams();

    // Filtros principales que no van en la ruta (otros principales, UUIDs, nombres) → query
    for (const key of PRIMARY_ORDER) {
        const v = values[key];
        if (v && key !== primaryKey) params.set(key, v);
    }
    for (const key of SECONDARY_KEYS) {
        const v = values[key];
        if (v && !(key === 'orden' && v === 'relevance')) params.set(key, v);
    }

    const path = primaryKey ? catalogPathFor(primaryKey, values[primaryKey] as string) : CATALOG_BASE_PATH;
    const qs = params.toString();
    return qs ? `${path}?${qs}` : path;
}

/** Valores efectivos del catálogo para una URL (ruta limpia + query). */
export function resolveCatalogUrl(pathname: string, params: URLSearchParams): CatalogUrlValues {
    return { ...readCatalogParams(params), ...parseCatalogPath(pathname) };
}
