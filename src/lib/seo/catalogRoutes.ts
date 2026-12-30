/**
 * URLs limpias del catálogo (única fuente de verdad).
 *
 * Jerarquía natural categoría → liga → equipo (siempre en minúsculas, sin UUIDs):
 *   /categorias/futbol                                ← categoría
 *   /categorias/futbol/premier-league                 ← categoría + liga
 *   /categorias/futbol/premier-league/liverpool       ← categoría + liga + equipo
 *   /ligas/premier-league                             ← liga sin categoría
 *   /ligas/premier-league/liverpool                   ← liga + equipo sin categoría
 *   /camisetas/real-madrid                            ← equipo sin liga
 *   /marcas/nike                                      ← marca
 *   /catalogo?…                                       ← catálogo general, búsquedas y filtros extra
 *
 * Lo usan: el hook de URL del catálogo, los links internos, la redirección 301
 * del middleware, los breadcrumbs, el canonical y el sitemap.
 */

import legacySlugs from '@/lib/config/legacySlugs.json';

export type CatalogPrimaryKey = 'equipo' | 'marca' | 'liga' | 'categoria';

/** Prefijo de ruta de cada tipo de página. */
export const CATALOG_ROUTE_PREFIX: Record<CatalogPrimaryKey, string> = {
    equipo: 'camisetas',
    marca: 'marcas',
    liga: 'ligas',
    categoria: 'categorias',
};

/** Ruta base del catálogo general. */
export const CATALOG_BASE_PATH = '/catalogo';

/** Filtros secundarios, en el orden en que se escriben en la query string. */
const SECONDARY_KEYS = [
    'query', 'color', 'equipacion', 'version', 'genero', 'precio', 'temporada', 'talla', 'orden', 'pagina',
] as const;
type SecondaryKey = (typeof SECONDARY_KEYS)[number];

/** Valores que son el punto de partida: no se escriben en la URL. */
const DEFAULT_SECONDARY: Partial<Record<SecondaryKey, string>> = { orden: 'relevance', pagina: '1' };

export type CatalogUrlValues = Partial<Record<CatalogPrimaryKey | SecondaryKey, string | null | undefined>>;

/** Alias aceptados en URLs viejas o externas (?team=, ?league=, ?q=…). */
export const CATALOG_PARAM_ALIASES: Record<CatalogPrimaryKey | SecondaryKey, string[]> = {
    equipo: ['equipo', 'team'],
    marca: ['marca', 'brand'],
    liga: ['liga', 'league'],
    categoria: ['categoria', 'category'],
    query: ['query', 'q'],
    color: ['color'],
    equipacion: ['equipacion', 'kit'],
    temporada: ['temporada', 'season'],
    genero: ['genero', 'gender'],
    precio: ['precio', 'price'],
    talla: ['talla', 'size'],
    version: ['version'],
    orden: ['orden', 'sortBy', 'sort'],
    pagina: ['pagina', 'page'],
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Solo slugs "limpios" pueden ir en la ruta (un UUID o un texto con espacios queda en la query). */
const PATH_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Normaliza un slug para usarlo en la URL (minúsculas, sin espacios alrededor).
 * Acepta slugs que en BD tengan mayúsculas ("Futbol", "Arsenal", "LaLiga", "Liga-Hondubet")
 * y rechaza UUIDs o textos con espacios/caracteres especiales.
 */
export function normalizePathSlug(value: string | null | undefined): string | null {
    if (!value) return null;
    const trimmed = value.trim();
    if (!trimmed || UUID_PATTERN.test(trimmed)) return null;
    const lower = trimmed.toLowerCase();
    return PATH_SLUG_PATTERN.test(lower) ? lower : null;
}

/** Convierte un nombre libre en slug URL limpio ("OnCloud" → "oncloud", "España" → "espana"). */
export function slugifyName(text: string | null | undefined): string | null {
    if (!text) return null;
    const slug = text
        .toLowerCase()
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .replace(/ñ/g, 'n')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    return normalizePathSlug(slug);
}

export function isPathSlug(value: string | null | undefined): value is string {
    return normalizePathSlug(value) !== null;
}

/** Entidad con id, slug opcional y nombre opcional (equipo, marca, liga, categoría…). */
export interface SluggedEntity {
    id: string;
    slug?: string | null;
    name?: string | null;
}

/**
 * Valor que se escribe en la URL para una entidad:
 * 1) su slug normalizado a minúsculas ("Arsenal" → "arsenal"),
 * 2) si no tiene slug en BD, un slug derivado del nombre ("OnCloud" → "oncloud"),
 * 3) último recurso: su id.
 */
export function entityUrlValue(entity: SluggedEntity): string {
    return normalizePathSlug(entity.slug) ?? slugifyName(entity.name) ?? entity.id;
}

/** ¿El valor de la URL (slug en cualquier capitalización o id viejo) corresponde a esta entidad? */
export function entityMatches(entity: SluggedEntity, value: string | null | undefined): boolean {
    if (!value) return false;
    if (entity.id === value) return true;
    const normVal = normalizePathSlug(value);
    if (!normVal) return false;
    const entitySlug = normalizePathSlug(entity.slug);
    if (entitySlug && entitySlug === normVal) return true;
    const nameSlug = slugifyName(entity.name);
    return Boolean(nameSlug && nameSlug === normVal);
}

/** Página pedida en la URL (1 si falta o no es un número válido). */
export function catalogPage(values: CatalogUrlValues): number {
    return /^[1-9]\d{0,3}$/.test(values.pagina ?? '') ? Number(values.pagina) : 1;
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

/**
 * Interpreta una ruta limpia:
 *   "/categorias/futbol"                          → { categoria: "futbol" }
 *   "/categorias/futbol/premier-league"           → { categoria: "futbol", liga: "premier-league" }
 *   "/categorias/futbol/premier-league/liverpool" → { categoria: "futbol", liga: "premier-league", equipo: "liverpool" }
 *   "/ligas/premier-league"                       → { liga: "premier-league" }
 *   "/ligas/premier-league/liverpool"             → { liga: "premier-league", equipo: "liverpool" }
 *   "/camisetas/real-madrid"                      → { equipo: "real-madrid" }
 *   "/marcas/nike"                                → { marca: "nike" }
 */
export function parseCatalogPath(pathname: string | null | undefined): CatalogUrlValues {
    if (!pathname) return {};
    const segments = pathname.split('/').filter(Boolean).map((s) => {
        try {
            return decodeURIComponent(s);
        } catch {
            return s;
        }
    });
    const [prefix, s1, s2, s3, extra] = segments;
    if (!prefix || !s1 || extra !== undefined) return {};

    // /categorias/{categoria}[/{liga}[/{equipo}]]
    if (prefix === CATALOG_ROUTE_PREFIX.categoria) {
        if (s3) return { categoria: s1, liga: s2, equipo: s3 };
        if (s2) return { categoria: s1, liga: s2 };
        return { categoria: s1 };
    }

    // /ligas/{liga}[/{equipo}]
    if (prefix === CATALOG_ROUTE_PREFIX.liga) {
        if (s3) return {};
        if (s2) return { liga: s1, equipo: s2 };
        return { liga: s1 };
    }

    if (s2) return {};
    const key = (Object.keys(CATALOG_ROUTE_PREFIX) as CatalogPrimaryKey[]).find(
        (k) => CATALOG_ROUTE_PREFIX[k] === prefix
    );
    return key ? { [key]: s1 } : {};
}

/** Ruta limpia de una entidad simple (siempre en minúsculas). */
export function catalogPathFor(key: CatalogPrimaryKey, slug: string): string {
    const clean = normalizePathSlug(slug) ?? slug;
    return `/${CATALOG_ROUTE_PREFIX[key]}/${encodeURIComponent(clean)}`;
}

/**
 * Ruta de una liga: dentro de su categoría si la tiene (/categorias/futbol/premier-league)
 * o, si no tiene categoría, /ligas/premier-league.
 */
export function leaguePathFor(leagueSlug: string, categorySlug?: string | null): string {
    const cleanLeague = normalizePathSlug(leagueSlug) ?? leagueSlug;
    const cleanCat = normalizePathSlug(categorySlug);
    return cleanCat
        ? `${catalogPathFor('categoria', cleanCat)}/${encodeURIComponent(cleanLeague)}`
        : catalogPathFor('liga', cleanLeague);
}

/** Enlace directo a una liga, sin pasar por la redirección de /ligas/{liga}. */
export function leagueHref(
    league: { slug?: string | null; category_id?: string | null },
    categories: readonly { id: string; slug?: string | null }[]
): string {
    const category = categories.find((c) => c.id === league.category_id);
    return buildCatalogHref({ liga: league.slug, categoria: category?.slug });
}

/**
 * Ruta de un equipo:
 *   categoría + liga → /categorias/futbol/premier-league/liverpool
 *   solo liga        → /ligas/premier-league/liverpool
 *   sin liga         → /camisetas/liverpool
 * Una escudería es a la vez equipo y liga: tiene una sola página, la de la liga.
 */
export function teamPathFor(
    teamSlug: string,
    leagueSlug?: string | null,
    categorySlug?: string | null
): string {
    const cleanTeam = normalizePathSlug(teamSlug) ?? teamSlug;
    const cleanLeague = normalizePathSlug(leagueSlug);
    if (cleanLeague === cleanTeam) return leaguePathFor(cleanLeague, categorySlug);
    if (cleanLeague) {
        return `${leaguePathFor(cleanLeague, categorySlug)}/${encodeURIComponent(cleanTeam)}`;
    }
    return catalogPathFor('equipo', cleanTeam);
}

/**
 * Construye el href canónico para un estado de filtros siguiendo la jerarquía natural:
 *   categoria + liga + equipo → /categorias/{cat}/{liga}/{equipo}
 *   categoria + liga          → /categorias/{cat}/{liga}
 *   liga + equipo             → /ligas/{liga}/{equipo}
 *   equipo                    → /camisetas/{equipo}
 *   marca                     → /marcas/{marca}
 *   liga                      → /ligas/{liga}
 *   categoria                 → /categorias/{cat}
 *   (ninguno)                 → /catalogo
 */
export function buildCatalogHref(values: CatalogUrlValues): string {
    const cat = normalizePathSlug(values.categoria);
    const liga = normalizePathSlug(values.liga);
    const equipo = normalizePathSlug(values.equipo);
    const marca = normalizePathSlug(values.marca);

    let path = CATALOG_BASE_PATH;
    const consumed = new Set<CatalogPrimaryKey>();

    if (cat && liga && equipo) {
        path = teamPathFor(equipo, liga, cat);
        consumed.add('categoria');
        consumed.add('liga');
        consumed.add('equipo');
    } else if (cat && liga) {
        path = leaguePathFor(liga, cat);
        consumed.add('categoria');
        consumed.add('liga');
    } else if (liga && equipo) {
        path = teamPathFor(equipo, liga);
        consumed.add('liga');
        consumed.add('equipo');
    } else if (equipo) {
        path = catalogPathFor('equipo', equipo);
        consumed.add('equipo');
    } else if (marca) {
        path = catalogPathFor('marca', marca);
        consumed.add('marca');
    } else if (liga) {
        path = catalogPathFor('liga', liga);
        consumed.add('liga');
    } else if (cat) {
        path = catalogPathFor('categoria', cat);
        consumed.add('categoria');
    }

    const params = new URLSearchParams();
    const primaryOrder: CatalogPrimaryKey[] = ['equipo', 'marca', 'liga', 'categoria'];
    for (const key of primaryOrder) {
        const raw = values[key];
        if (raw && !consumed.has(key)) {
            params.set(key, normalizePathSlug(raw) ?? raw);
        }
    }
    for (const key of SECONDARY_KEYS) {
        const v = values[key];
        if (v && v !== DEFAULT_SECONDARY[key]) params.set(key, v);
    }

    const qs = params.toString();
    return qs ? `${path}?${qs}` : path;
}

/**
 * Cambia los slugs renombrados por el vigente, para no perder las URLs que Google ya conoce.
 * Al renombrar un slug en el admin, agregar aquí el anterior: src/lib/config/legacySlugs.json
 */
function replaceLegacySlugs(values: CatalogUrlValues): CatalogUrlValues {
    const result = { ...values };
    for (const key of Object.keys(CATALOG_ROUTE_PREFIX) as CatalogPrimaryKey[]) {
        const renamed: Record<string, string> = legacySlugs[key];
        const slug = normalizePathSlug(result[key]);
        if (slug && Object.hasOwn(renamed, slug)) result[key] = renamed[slug];
    }
    return result;
}

/** Valores efectivos del catálogo para una URL (ruta limpia + query). */
export function resolveCatalogUrl(pathname: string, params: URLSearchParams): CatalogUrlValues {
    return replaceLegacySlugs({ ...readCatalogParams(params), ...parseCatalogPath(pathname) });
}
