import { createAdminClient } from '@/lib/supabase/admin';
import { SITE_CONFIG, formatLeadTime } from '@/lib/config/site';
import {
    catalogPathFor,
    entityUrlValue,
    leaguePathFor,
    normalizePathSlug,
    slugifyName,
    teamPathFor,
    type CatalogPrimaryKey,
} from '@/lib/seo/catalogRoutes';

/** Equipo, liga, categoría o marca que tiene su propia página limpia. */
export interface CatalogEntity {
    key: CatalogPrimaryKey;
    id: string;
    /** Todos los IDs que comparten este slug (cubre duplicados en BD como "manchester-united"). */
    aliasIds?: string[];
    name: string;
    slug: string;
    seoDescription: string | null;
    /** Para equipos: liga a la que pertenecen (si existe) */
    leagueName?: string | null;
    /**
     * Para equipos: slug de su liga propia si tiene productos activos en ella
     * (define /categorias/{cat}/{liga}/{equipo} o /ligas/{liga}/{equipo}).
     */
    leagueSlug?: string | null;
    /**
     * Para ligas y equipos: slug de su categoría propia si tiene productos activos en ella
     * (define /categorias/{cat}/{liga}[/{equipo}]; si es null, usa /ligas o /camisetas).
     */
    categorySlug?: string | null;
}

/** URL canónica de la página de una entidad siguiendo categoría → liga → equipo. */
export function entityCanonicalPath(entity: CatalogEntity): string {
    if (entity.key === 'equipo') return teamPathFor(entity.slug, entity.leagueSlug, entity.categorySlug);
    if (entity.key === 'liga') return leaguePathFor(entity.slug, entity.categorySlug);
    return catalogPathFor(entity.key, entity.slug);
}

export interface CatalogSeoContent {
    heading: string;
    paragraphs: string[];
}

const ENTITY_TABLE: Record<CatalogPrimaryKey, { table: string; productColumn: string }> = {
    equipo: { table: 'teams', productColumn: 'team_id' },
    liga: { table: 'leagues', productColumn: 'league_id' },
    categoria: { table: 'categories', productColumn: 'category_id' },
    marca: { table: 'brands', productColumn: 'brand_id' },
};

type RawCategory = { id: string; slug?: string | null };
type RawLeague = { id: string; name: string; slug?: string | null; categories?: RawCategory | RawCategory[] | null };
type RawEntityRow = {
    id: string;
    name: string;
    slug: string | null;
    seo_description: string | null;
    leagues?: RawLeague | RawLeague[] | null;
    categories?: RawCategory | RawCategory[] | null;
};

/**
 * Busca la entidad activa por slug (insensible a mayúsculas/minúsculas y tolerante a
 * duplicados o slugs vacíos en BD). Devuelve null si no existe (la página responde 404).
 */
export async function getCatalogEntity(key: CatalogPrimaryKey, slug: string): Promise<CatalogEntity | null> {
    const cleanSlug = normalizePathSlug(slug);
    if (!cleanSlug) return null;

    const supabase = createAdminClient();
    const { table, productColumn } = ENTITY_TABLE[key];
    const select =
        key === 'equipo'
            ? 'id, name, slug, seo_description, leagues(id, name, slug, categories(id, slug))'
            : key === 'liga'
            ? 'id, name, slug, seo_description, categories(id, slug)'
            : 'id, name, slug, seo_description';

    // 1. Búsqueda insensible a mayúsculas ("arsenal" encuentra "Arsenal", "futbol" encuentra "Futbol")
    const { data, error } = await supabase
        .from(table)
        .select(select)
        .ilike('slug', cleanSlug)
        .is('deleted_at', null)
        .limit(10);

    let matches = (!error && Array.isArray(data) ? (data as unknown as RawEntityRow[]) : []);

    // 2. Fallback por nombre slugificado (cubre registros con slug vacío en BD como "OnCloud")
    if (matches.length === 0) {
        const { data: allRows } = await supabase
            .from(table)
            .select(select)
            .is('deleted_at', null)
            .limit(300);
        matches = ((allRows || []) as unknown as RawEntityRow[]).filter(
            (r) => normalizePathSlug(r.slug) === cleanSlug || slugifyName(r.name) === cleanSlug
        );
    }

    if (matches.length === 0) return null;

    // 3. Si hay filas duplicadas con el mismo slug (ej. "manchester-united"), elegir la que tiene productos activos
    let row = matches[0];
    const aliasIds = matches.map((m) => m.id);
    if (matches.length > 1) {
        const { data: activeProds } = await supabase
            .from('products')
            .select(productColumn)
            .in(productColumn, aliasIds)
            .eq('active', true)
            .is('deleted_at', null)
            .limit(50);
        const withProducts = new Set(
            ((activeProds || []) as unknown as Record<string, unknown>[]).map((p) => p[productColumn] as string)
        );
        const preferred = matches.find((m) => withProducts.has(m.id));
        if (preferred) row = preferred;
    }

    const league = Array.isArray(row.leagues) ? row.leagues[0] : row.leagues;
    const directCat = Array.isArray(row.categories) ? row.categories[0] : row.categories;
    const leagueCat = league ? (Array.isArray(league.categories) ? league.categories[0] : league.categories) : null;

    let canonicalLeagueSlug: string | null = null;
    let canonicalCategorySlug: string | null = null;

    if (key === 'liga' && directCat?.id) {
        const catSlug = normalizePathSlug(directCat.slug);
        if (catSlug) {
            const [direct, linked] = await Promise.all([
                supabase
                    .from('products')
                    .select('id')
                    .eq('league_id', row.id)
                    .eq('category_id', directCat.id)
                    .eq('active', true)
                    .is('deleted_at', null)
                    .limit(1),
                supabase
                    .from('products')
                    .select('id, product_leagues!inner(league_id)')
                    .eq('product_leagues.league_id', row.id)
                    .eq('category_id', directCat.id)
                    .eq('active', true)
                    .is('deleted_at', null)
                    .limit(1),
            ]);
            if (direct.data?.length || linked.data?.length) {
                canonicalCategorySlug = catSlug;
            }
        }
    } else if (key === 'equipo' && league?.id) {
        const lSlug = normalizePathSlug(league.slug);
        if (lSlug) {
            const [direct, linked] = await Promise.all([
                supabase
                    .from('products')
                    .select('id, category_id')
                    .in('team_id', aliasIds)
                    .eq('league_id', league.id)
                    .eq('active', true)
                    .is('deleted_at', null)
                    .limit(20),
                supabase
                    .from('products')
                    .select('id, category_id, product_leagues!inner(league_id)')
                    .in('team_id', aliasIds)
                    .eq('product_leagues.league_id', league.id)
                    .eq('active', true)
                    .is('deleted_at', null)
                    .limit(20),
            ]);
            const combined = [...(direct.data || []), ...(linked.data || [])] as Array<{
                id: string;
                category_id: string | null;
            }>;
            if (combined.length > 0) {
                canonicalLeagueSlug = lSlug;
                const catSlug = normalizePathSlug(leagueCat?.slug);
                if (leagueCat?.id && catSlug && combined.some((p) => p.category_id === leagueCat.id)) {
                    canonicalCategorySlug = catSlug;
                }
            }
        }
    }

    return {
        key,
        id: row.id,
        aliasIds,
        name: row.name,
        slug: entityUrlValue(row),
        seoDescription: row.seo_description?.trim() || null,
        leagueName: league?.name ?? null,
        leagueSlug: canonicalLeagueSlug,
        categorySlug: canonicalCategorySlug,
    };
}

interface EntityStats {
    productCount: number;
    minPrice: number | null;
    hasPlayerVersion: boolean;
    hasFanVersion: boolean;
    allowsPersonalization: boolean;
}

/** Datos reales del catálogo de la entidad (para el texto automático). */
async function getEntityStats(entity: CatalogEntity): Promise<EntityStats> {
    const supabase = createAdminClient();
    const { productColumn } = ENTITY_TABLE[entity.key];
    const entityIds = entity.aliasIds?.length ? entity.aliasIds : [entity.id];

    // Las ligas también se asignan vía product_leagues (igual que el catálogo)
    let extraProductIds: string[] = [];
    if (entity.key === 'liga') {
        const { data: links } = await supabase
            .from('product_leagues')
            .select('product_id')
            .in('league_id', entityIds);
        extraProductIds = (links || []).map((l: { product_id: string }) => l.product_id).filter(Boolean);
    }

    let query = supabase
        .from('products')
        .select('id, allows_personalization, product_variants(version, price, active)')
        .eq('active', true)
        .is('deleted_at', null);
    if (extraProductIds.length) {
        query = query.or(`${productColumn}.in.(${entityIds.join(',')}),id.in.(${extraProductIds.join(',')})`);
    } else if (entityIds.length > 1) {
        query = query.in(productColumn, entityIds);
    } else {
        query = query.eq(productColumn, entity.id);
    }
    const { data } = await query;

    const rows = (data || []) as Array<{
        allows_personalization: boolean | null;
        product_variants: { version: string | null; price: number | null; active: boolean | null }[] | null;
    }>;
    const variants = rows.flatMap((r) => (r.product_variants || []).filter((v) => v.active !== false));
    const prices = variants.map((v) => Number(v.price)).filter((p) => Number.isFinite(p) && p > 0);
    const versions = variants.map((v) => (v.version || '').toLowerCase());

    return {
        productCount: rows.length,
        minPrice: prices.length ? Math.min(...prices) : null,
        hasPlayerVersion: versions.some((v) => v.includes('jugador') || v.includes('player')),
        hasFanVersion: versions.some((v) => v.includes('aficionado') || v.includes('fan')),
        allowsPersonalization: rows.some((r) => r.allows_personalization !== false),
    };
}

const HEADING_BY_KEY: Record<CatalogPrimaryKey, (name: string) => string> = {
    equipo: (n) => `Camisetas de ${n} en ${SITE_CONFIG.country}`,
    liga: (n) => `Camisetas de ${n} en ${SITE_CONFIG.country}`,
    categoria: (n) => `${n} en ${SITE_CONFIG.country}`,
    marca: (n) => `${n} en ${SITE_CONFIG.country}`,
};

function formatPrice(value: number): string {
    return new Intl.NumberFormat('es-HN', { maximumFractionDigits: 0 }).format(value);
}

/**
 * Texto SEO de la página: el que escribe el admin (seo_description) o, si está
 * vacío, uno generado con datos reales del catálogo de esa entidad.
 */
export async function getCatalogSeoContent(entity: CatalogEntity): Promise<CatalogSeoContent> {
    const heading = HEADING_BY_KEY[entity.key](entity.name);

    if (entity.seoDescription) {
        return {
            heading,
            paragraphs: entity.seoDescription.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean),
        };
    }

    const stats = await getEntityStats(entity);
    const paragraphs: string[] = [];

    // 1. Qué hay y cuánto cuesta
    const versions =
        stats.hasPlayerVersion && stats.hasFanVersion
            ? 'en versión jugador y versión aficionado'
            : stats.hasPlayerVersion
            ? 'en versión jugador'
            : stats.hasFanVersion
            ? 'en versión aficionado'
            : '';
    const subject =
        entity.key === 'equipo' || entity.key === 'liga' ? `camisetas de ${entity.name}` : `productos de ${entity.name}`;
    const leagueContext = entity.key === 'equipo' && entity.leagueName ? ` (${entity.leagueName})` : '';
    const countText =
        stats.productCount > 0
            ? `Tenemos ${stats.productCount} ${stats.productCount === 1 ? 'modelo' : 'modelos'} de ${subject}${leagueContext}`
            : `Encargamos ${subject}${leagueContext}`;
    const priceText = stats.minPrice ? `, desde L ${formatPrice(stats.minPrice)}` : '';
    paragraphs.push(`${countText}${versions ? ` ${versions}` : ''}${priceText}.`);

    // 2. Cómo se compra (bajo pedido + tiempos + personalización)
    const personalization = stats.allowsPersonalization
        ? ' Puedes personalizarla con nombre, número y parches oficiales.'
        : '';
    paragraphs.push(
        `Trabajamos bajo pedido desde ${SITE_CONFIG.location}: haces tu pedido, lo confirmamos contigo y llega en ${formatLeadTime()}.${personalization}`
    );

    // 3. Tallas y envío
    paragraphs.push(
        `Te ayudamos a elegir la talla por WhatsApp y enviamos a los 18 departamentos de ${SITE_CONFIG.country}.`
    );

    return { heading, paragraphs };
}
