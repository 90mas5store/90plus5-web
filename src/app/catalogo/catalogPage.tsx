import { Suspense } from 'react';
import { notFound, permanentRedirect } from 'next/navigation';
import type { Metadata } from 'next';
import CatalogoContent from './CatalogoContent';
import { CatalogPageSkeleton } from '@/components/skeletons/ProductSkeletons';
import { getConfig, getCatalogPaginated } from '@/lib/api';
import { createAdminClient } from '@/lib/supabase/admin';
import { SEO, SITE_CONFIG } from '@/lib/config/site';
import { buildMetadata } from '@/lib/seo/buildMetadata';
import {
    buildCatalogHref,
    isPathSlug,
    readCatalogParams,
    type CatalogPrimaryKey,
    type CatalogUrlValues,
} from '@/lib/seo/catalogRoutes';
import {
    entityCanonicalPath,
    getCatalogEntity,
    getCatalogSeoContent,
    type CatalogEntity,
} from '@/lib/catalog/catalogEntities';
import { getSearchSettings } from '@/lib/search/searchSettings';
import type { SearchExecutionMeta } from '@/lib/search/searchEngine';
import type { SortOption } from '@/components/catalogo/CatalogFilterPanel';
import type { Product } from '@/lib/types';

export type RawSearchParams =
    | { [key: string]: string | string[] | undefined }
    | Promise<{ [key: string]: string | string[] | undefined }>;

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Convierte los searchParams de Next en valores del catálogo (+ filtro fijo de la ruta). */
export async function readCatalogValues(
    searchParams: RawSearchParams,
    fixed: CatalogUrlValues = {}
): Promise<CatalogUrlValues> {
    const raw = (await Promise.resolve(searchParams)) || {};
    const params = new URLSearchParams();
    Object.entries(raw).forEach(([k, v]) => {
        const value = Array.isArray(v) ? v[0] : v;
        if (value) params.set(k, value);
    });
    return { ...readCatalogParams(params), ...fixed };
}

const normalize = (s: string) =>
    (s || '').toString().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');

/** Título (sin marca) según la entidad principal de la página. */
const TITLE_BY_KEY: Record<CatalogPrimaryKey, (name: string) => string> = {
    equipo: (n) => `Camisetas de ${n} ${SEO.geoSuffix}`,
    liga: (n) => `Camisetas de ${n} ${SEO.geoSuffix}`,
    categoria: (n) => `${n} ${SEO.geoSuffix}`,
    marca: (n) => `Ropa deportiva y camisetas ${n} ${SEO.geoSuffix}`,
};

const META_DESCRIPTION_MAX = 160;

function truncate(text: string, max: number): string {
    if (text.length <= max) return text;
    return `${text.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
}

// ───────────────────────── Metadata ─────────────────────────

/** Metadata de una página de entidad (/camisetas/x, /ligas/x…). */
export async function buildEntityMetadata(entity: CatalogEntity): Promise<Metadata> {
    const seo = await getCatalogSeoContent(entity);
    return buildMetadata({
        title: TITLE_BY_KEY[entity.key](entity.name),
        description: truncate(seo.paragraphs.join(' '), META_DESCRIPTION_MAX),
        path: entityCanonicalPath(entity),
    });
}

/** Metadata de /catalogo (general, búsquedas y filtros que no tienen ruta limpia). */
export async function buildGeneralCatalogMetadata(values: CatalogUrlValues): Promise<Metadata> {
    const config = await getConfig();
    let displayName: string | undefined;

    if (values.categoria && config?.categorias) {
        const n = normalize(values.categoria);
        displayName = config.categorias.find((c) => (c.slug && normalize(c.slug) === n) || normalize(c.nombre) === n)?.nombre;
    } else if (values.liga && config?.ligas) {
        const n = normalize(values.liga);
        displayName = config.ligas.find((l) => (l.slug && normalize(l.slug) === n) || normalize(l.nombre) === n)?.nombre;
    } else if (values.query) {
        displayName = `Resultados para "${values.query}"`;
    }

    const title = displayName ? `${displayName} ${SEO.geoSuffix}` : SEO.catalogH1;
    const description = `Explora nuestra colección de ${displayName || SEO.catalogH1.toLowerCase()}: prendas oficiales bajo pedido con envíos a todo ${SITE_CONFIG.country}.`;

    // Canonical: solo el filtro principal (las combinaciones apuntan a la página base)
    const canonical = buildCatalogHref({
        equipo: values.equipo,
        marca: values.marca,
        liga: values.liga,
        categoria: values.categoria,
    });

    return buildMetadata({
        title,
        description,
        path: canonical,
        // Búsquedas libres no se indexan: son infinitas y duplican contenido
        noIndex: Boolean(values.query),
    });
}

// ───────────────────────── Página ─────────────────────────

interface CatalogPageViewProps {
    values: CatalogUrlValues;
    entity?: CatalogEntity | null;
}

/** Render del catálogo (SSR de productos + cliente interactivo). */
export async function CatalogPageView({ values, entity = null }: CatalogPageViewProps) {
    const config = await getConfig();

    // Resolver slugs → IDs (la entidad de la ruta ya viene resuelta)
    let categoryId: string | undefined;
    if (entity?.key === 'categoria') categoryId = entity.id;
    else if (values.categoria && config?.categorias) {
        const n = normalize(values.categoria);
        categoryId = config.categorias.find((c) => (c.slug && normalize(c.slug) === n) || normalize(c.nombre) === n)?.id;
    }

    let leagueId: string | undefined;
    if (entity?.key === 'liga') leagueId = entity.id;
    else if (values.liga && config?.ligas) {
        const n = normalize(values.liga);
        leagueId = config.ligas.find((l) => (l.slug && normalize(l.slug) === n) || normalize(l.nombre) === n)?.id;
    }

    let teamId: string | undefined;
    if (entity?.key === 'equipo') teamId = entity.id;
    else if (values.equipo) {
        if (UUID_REGEX.test(values.equipo)) teamId = values.equipo;
        else {
            try {
                const { data: t } = await createAdminClient()
                    .from('teams')
                    .select('id')
                    .or(`slug.eq.${values.equipo},name.ilike.%${values.equipo}%`)
                    .limit(1)
                    .maybeSingle();
                if (t?.id) teamId = t.id;
            } catch {
                /* fallback: se filtra por el valor crudo */
            }
        }
    }

    let brandId: string | undefined;
    if (entity?.key === 'marca') brandId = entity.id;
    else if (values.marca && config?.marcas) {
        const m = values.marca;
        brandId = config.marcas.find((b) => (b.slug && b.slug === m) || normalize(b.name) === normalize(m) || b.id === m)?.id;
    }

    let priceMin: number | undefined;
    let priceMax: number | undefined;
    if (values.precio) {
        const [min, max] = values.precio.split('-').map(Number);
        if (!isNaN(min)) priceMin = min;
        if (!isNaN(max)) priceMax = max;
    }

    const searchSettings = values.query ? await getSearchSettings().catch(() => undefined) : undefined;

    const [catalogResult, topSellerIds, seoContent] = await Promise.all([
        getCatalogPaginated({
            page: 1,
            limit: 24,
            query: values.query || undefined,
            categoryId,
            leagueId,
            teamId: teamId || values.equipo || undefined,
            brandId: brandId || values.marca || undefined,
            gender: values.genero || undefined,
            season: values.temporada || undefined,
            size: values.talla || undefined,
            version: values.version || undefined,
            sortBy: (values.orden || undefined) as SortOption | undefined,
            priceMin,
            priceMax,
            searchSettings,
        }).catch((err) => {
            console.error('Error fetching catalog:', err);
            return { data: [] as Product[], count: 0, searchMeta: undefined as SearchExecutionMeta | undefined };
        }),
        getTopSellerIds(),
        entity ? getCatalogSeoContent(entity) : Promise.resolve(null),
    ]);

    return (
        <Suspense fallback={<CatalogPageSkeleton />}>
            <CatalogoContent
                initialConfig={config}
                initialProducts={catalogResult.data || []}
                initialTotal={catalogResult.count || 0}
                initialSearchMeta={catalogResult.searchMeta}
                topSellerIds={topSellerIds}
                seoContent={seoContent}
                routeTeam={entity?.key === 'equipo' ? { slug: entity.slug, name: entity.name } : null}
            />
        </Suspense>
    );
}

/** Top 5 productos más vendidos (para la insignia "TOP"). */
async function getTopSellerIds(): Promise<string[]> {
    try {
        const { data: salesData } = await createAdminClient()
            .from('order_items')
            .select('product_id')
            .not('product_id', 'is', null);
        if (!salesData) return [];
        const counts = new Map<string, number>();
        for (const row of salesData) {
            if (row.product_id) counts.set(row.product_id, (counts.get(row.product_id) || 0) + 1);
        }
        return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id]) => id);
    } catch {
        return [];
    }
}

/**
 * Equipo con liga: su URL canónica vive dentro de la liga → 301
 * (/camisetas/manchester-city → /ligas/premier-league/manchester-city), conservando filtros.
 */
function redirectTeamToLeague(entity: CatalogEntity, values: CatalogUrlValues) {
    if (entity.key !== 'equipo' || !isPathSlug(entity.leagueSlug)) return;
    permanentRedirect(buildCatalogHref({ ...values, liga: values.liga || entity.leagueSlug }));
}

// ─────────────── Fábrica de páginas limpias por tipo ───────────────

interface EntityPageProps {
    params: { slug: string } | Promise<{ slug: string }>;
    searchParams: RawSearchParams;
}

/**
 * Crea `generateMetadata` y la página para una ruta limpia (/camisetas/[slug], …).
 * Si el slug no existe, responde 404.
 */
export function createCatalogEntityPage(key: CatalogPrimaryKey) {
    async function resolve(params: EntityPageProps['params']) {
        const { slug } = await Promise.resolve(params);
        return getCatalogEntity(key, decodeURIComponent(slug));
    }

    async function generateMetadata({ params, searchParams }: EntityPageProps): Promise<Metadata> {
        const entity = await resolve(params);
        // notFound()/redirect aquí (antes del streaming) garantizan un 404/301 real
        if (!entity) notFound();
        redirectTeamToLeague(entity, await readCatalogValues(searchParams, { [key]: entity.slug }));
        return buildEntityMetadata(entity);
    }

    async function EntityPage({ params, searchParams }: EntityPageProps) {
        const entity = await resolve(params);
        if (!entity) notFound();
        const values = await readCatalogValues(searchParams, { [key]: entity.slug });
        redirectTeamToLeague(entity, values);
        return <CatalogPageView values={values} entity={entity} />;
    }

    return { generateMetadata, EntityPage };
}

// ─────────── Equipo dentro de una liga: /ligas/[slug]/[equipo] ───────────

interface TeamInLeaguePageProps {
    params: { slug: string; equipo: string } | Promise<{ slug: string; equipo: string }>;
    searchParams: RawSearchParams;
}

/**
 * Página de un equipo navegando dentro de una liga. La URL canónica es la de su liga
 * propia: si se llega desde otra (ej. Champions League), el canonical apunta a
 * /ligas/premier-league/manchester-city y no hay contenido duplicado.
 */
export function createTeamInLeaguePage() {
    async function resolve(params: TeamInLeaguePageProps['params']) {
        const { slug, equipo } = await Promise.resolve(params);
        const [league, team] = await Promise.all([
            getCatalogEntity('liga', decodeURIComponent(slug)),
            getCatalogEntity('equipo', decodeURIComponent(equipo)),
        ]);
        return league && team ? { league, team } : null;
    }

    async function generateMetadata({ params }: TeamInLeaguePageProps): Promise<Metadata> {
        const resolved = await resolve(params);
        if (!resolved) notFound();
        return buildEntityMetadata(resolved.team);
    }

    async function TeamInLeaguePage({ params, searchParams }: TeamInLeaguePageProps) {
        const resolved = await resolve(params);
        if (!resolved) notFound();
        const values = await readCatalogValues(searchParams, {
            liga: resolved.league.slug,
            equipo: resolved.team.slug,
        });
        return <CatalogPageView values={values} entity={resolved.team} />;
    }

    return { generateMetadata, TeamInLeaguePage };
}
