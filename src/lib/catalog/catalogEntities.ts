import { createAdminClient } from '@/lib/supabase/admin';
import { SITE_CONFIG, formatLeadTime } from '@/lib/config/site';
import type { CatalogPrimaryKey } from '@/lib/seo/catalogRoutes';
import { catalogPathFor, teamPathFor } from '@/lib/seo/catalogRoutes';

/** Equipo, liga, categoría o marca que tiene su propia página limpia. */
export interface CatalogEntity {
    key: CatalogPrimaryKey;
    id: string;
    name: string;
    slug: string;
    seoDescription: string | null;
    /** Para equipos: liga a la que pertenecen (si existe) */
    leagueName?: string | null;
    /**
     * Para equipos: slug de su liga propia si tiene productos activos en ella
     * (define la URL canónica /ligas/{liga}/{equipo}; si es null, usa /camisetas/{equipo}).
     */
    leagueSlug?: string | null;
}

/** URL canónica de la página de una entidad (equipos con liga van dentro de la liga). */
export function entityCanonicalPath(entity: CatalogEntity): string {
    return entity.key === 'equipo' ? teamPathFor(entity.slug, entity.leagueSlug) : catalogPathFor(entity.key, entity.slug);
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

/** Busca la entidad activa por slug. null si no existe (la página responde 404). */
export async function getCatalogEntity(key: CatalogPrimaryKey, slug: string): Promise<CatalogEntity | null> {
    const supabase = createAdminClient();
    const { table } = ENTITY_TABLE[key];
    const select = key === 'equipo' ? 'id, name, slug, seo_description, leagues(id, name, slug)' : 'id, name, slug, seo_description';

    const { data, error } = await supabase
        .from(table)
        .select(select)
        .eq('slug', slug)
        .is('deleted_at', null)
        .maybeSingle();

    if (error || !data) return null;
    const row = data as unknown as {
        id: string;
        name: string;
        slug: string;
        seo_description: string | null;
        leagues?: { id: string; name: string; slug?: string | null } | { id: string; name: string; slug?: string | null }[] | null;
    };
    const league = Array.isArray(row.leagues) ? row.leagues[0] : row.leagues;

    // Solo usar /ligas/{liga}/{equipo} si el equipo tiene al menos 1 producto activo en esa liga
    // (evita redirigir /camisetas/{equipo} a una página de liga vacía).
    let canonicalLeagueSlug: string | null = null;
    if (key === 'equipo' && league?.id && league.slug) {
        const [direct, linked] = await Promise.all([
            supabase.from('products').select('id').eq('team_id', row.id).eq('league_id', league.id).eq('active', true).limit(1),
            supabase
                .from('products')
                .select('id, product_leagues!inner(league_id)')
                .eq('team_id', row.id)
                .eq('product_leagues.league_id', league.id)
                .eq('active', true)
                .limit(1),
        ]);
        if (direct.data?.length || linked.data?.length) {
            canonicalLeagueSlug = league.slug;
        }
    }

    return {
        key,
        id: row.id,
        name: row.name,
        slug: row.slug,
        seoDescription: row.seo_description?.trim() || null,
        leagueName: league?.name ?? null,
        leagueSlug: canonicalLeagueSlug,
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

    // Las ligas también se asignan vía product_leagues (igual que el catálogo)
    let extraProductIds: string[] = [];
    if (entity.key === 'liga') {
        const { data: links } = await supabase.from('product_leagues').select('product_id').eq('league_id', entity.id);
        extraProductIds = (links || []).map((l: { product_id: string }) => l.product_id).filter(Boolean);
    }

    let query = supabase
        .from('products')
        .select('id, allows_personalization, product_variants(version, price, active)')
        .eq('active', true)
        .is('deleted_at', null);
    query = extraProductIds.length
        ? query.or(`${productColumn}.eq.${entity.id},id.in.(${extraProductIds.join(',')})`)
        : query.eq(productColumn, entity.id);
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
