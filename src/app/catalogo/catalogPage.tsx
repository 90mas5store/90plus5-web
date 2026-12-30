import { Suspense } from 'react';
import { notFound, permanentRedirect } from 'next/navigation';
import type { Metadata } from 'next';
import CatalogoContent from './CatalogoContent';
import CatalogAlertSignup from '@/components/alerts/CatalogAlertSignup';
import { CatalogPageSkeleton } from '@/components/skeletons/ProductSkeletons';
import { getConfig, getCatalogPaginated } from '@/lib/api';
import { createAdminClient } from '@/lib/supabase/admin';
import { SEO, SITE_CONFIG } from '@/lib/config/site';
import { buildMetadata } from '@/lib/seo/buildMetadata';
import { PRODUCTS_PER_PAGE } from '@/constants/catalogo';
import { loadCatalogFacets } from '@/lib/catalog/facets';
import {
    buildCatalogHref,
    catalogPage,
    catalogPathFor,
    isPathSlug,
    leaguePathFor,
    readCatalogParams,
    type CatalogPrimaryKey,
    type CatalogUrlValues,
} from '@/lib/seo/catalogRoutes';
import {
    entityCanonicalPath,
    entityTitle,
    getCatalogEntity,
    getCatalogSeoContent,
    type CatalogEntity,
} from '@/lib/catalog/catalogEntities';
import { buildFaqJsonLd, buildItemListJsonLd } from '@/lib/seo/catalogJsonLd';
import { buildBreadcrumbJsonLd, type BreadcrumbTrailItem } from '@/lib/seo/productJsonLd';
import { getCatalogRanking } from '@/lib/catalog/ranking.server';
import { getSearchSettings } from '@/lib/search/searchSettings';
import type { SearchExecutionMeta } from '@/lib/search/searchEngine';
import { getProductDetailsSettings } from '@/lib/productDetailsSettings';
import type { SortOption } from '@/lib/catalog/filters';
import type { Product } from '@/lib/types';

export type RawSearchParams =
    | { [key: string]: string | string[] | undefined }
    | Promise<{ [key: string]: string | string[] | undefined }>;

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

const META_DESCRIPTION_MAX = 160;

function truncate(text: string, max: number): string {
    if (text.length <= max) return text;
    return `${text.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
}

/** Desde la página 2, título y dirección propios: cada una muestra productos distintos. */
function withPage(title: string, values: CatalogUrlValues): string {
    const page = catalogPage(values);
    return page > 1 ? `${title} · Página ${page}` : title;
}

function withPageParam(path: string, values: CatalogUrlValues): string {
    const page = catalogPage(values);
    return page > 1 ? `${path}?pagina=${page}` : path;
}

// ───────────────────────── Metadata ─────────────────────────

/** Metadata de una página de entidad (/camisetas/x, /ligas/x…). */
export async function buildEntityMetadata(entity: CatalogEntity, values: CatalogUrlValues): Promise<Metadata> {
    const seo = await getCatalogSeoContent(entity);
    return buildMetadata({
        title: withPage(entityTitle(entity), values),
        description: truncate(seo.paragraphs.join(' '), META_DESCRIPTION_MAX),
        path: withPageParam(entityCanonicalPath(entity), values),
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
    const description = `Explorá nuestra colección de ${displayName || SEO.catalogH1.toLowerCase()}: prendas bajo pedido con envíos a todo ${SITE_CONFIG.country}.`;

    // Canonical: solo el filtro principal (las combinaciones apuntan a la página base)
    const canonical = buildCatalogHref({
        equipo: values.equipo,
        marca: values.marca,
        liga: values.liga,
        categoria: values.categoria,
    });

    return buildMetadata({
        title: withPage(title, values),
        description,
        path: withPageParam(canonical, values),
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

    // El equipo se pasa por slug/UUID a getCatalogPaginated (resolveTeamIdsBySlugOrId cubre
    // mayúsculas, duplicados en BD y slugs vacíos).
    const teamFilterValue = entity?.key === 'equipo' ? entity.slug : values.equipo || undefined;

    let brandId: string | undefined;
    if (entity?.key === 'marca') brandId = entity.id;
    else if (values.marca && config?.marcas) {
        const m = values.marca;
        const nm = normalize(m);
        brandId = config.marcas.find((b) => (b.slug && normalize(b.slug) === nm) || normalize(b.name) === nm || b.id === m)?.id;
    }

    let priceMin: number | undefined;
    let priceMax: number | undefined;
    if (values.precio) {
        const [min, max] = values.precio.split('-').map(Number);
        if (!isNaN(min)) priceMin = min;
        if (!isNaN(max)) priceMax = max;
    }

    const searchSettings = values.query ? await getSearchSettings().catch(() => undefined) : undefined;

    const page = catalogPage(values);
    const [rankedIds, topSellerIds, productDetails] = await Promise.all([
        getCatalogRanking(),
        getTopSellerIds(),
        getProductDetailsSettings(),
    ]);

    const [catalogResult, facets, seoContent] = await Promise.all([
        getCatalogPaginated({
            page,
            limit: PRODUCTS_PER_PAGE,
            query: values.query || undefined,
            categoryId,
            leagueId,
            teamId: teamFilterValue,
            brandId: brandId || values.marca || undefined,
            color: values.color || undefined,
            kit: values.equipacion || undefined,
            gender: values.genero || undefined,
            season: values.temporada || undefined,
            size: values.talla || undefined,
            version: values.version || undefined,
            sortBy: (values.orden || undefined) as SortOption | undefined,
            priceMin,
            priceMax,
            searchSettings,
            rankedIds,
            topSellerIds,
        }).catch((err) => {
            console.error('Error fetching catalog:', err);
            return { data: [] as Product[], count: 0, searchMeta: undefined as SearchExecutionMeta | undefined };
        }),
        loadCatalogFacets(leagueId, categoryId),
        entity ? getCatalogSeoContent(entity) : Promise.resolve(null),
    ]);

    // Una página más allá de la última no existe
    if (page > 1 && catalogResult.count > 0 && catalogResult.data.length === 0) notFound();

    // Datos estructurados de la página de entidad: ruta, productos y preguntas visibles
    const jsonLd: object[] = [];
    if (entity) {
        const category = values.categoria
            ? config?.categorias?.find((c) => c.slug && normalize(c.slug) === normalize(values.categoria!))
            : undefined;
        const league = values.liga
            ? config?.ligas?.find((l) => l.slug && normalize(l.slug) === normalize(values.liga!))
            : undefined;
        const trail: BreadcrumbTrailItem[] = [];
        if (category && entity.key !== 'categoria') {
            trail.push({ label: category.nombre, href: catalogPathFor('categoria', values.categoria!) });
        }
        if (league && entity.key === 'equipo') {
            trail.push({ label: league.nombre, href: leaguePathFor(values.liga!, values.categoria) });
        }
        trail.push({ label: entity.name });
        jsonLd.push(buildBreadcrumbJsonLd(trail, entityCanonicalPath(entity)));

        const slugs = (catalogResult.data || []).map((p) => p.slug).filter((s): s is string => Boolean(s));
        if (slugs.length) jsonLd.push(buildItemListJsonLd(slugs));
        if (seoContent?.faqs.length) jsonLd.push(buildFaqJsonLd(seoContent.faqs));
    }

    return (
        <>
        {jsonLd.map((data, i) => (
            <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />
        ))}
        <Suspense fallback={<CatalogPageSkeleton />}>
            <CatalogoContent
                initialConfig={config}
                initialProducts={catalogResult.data || []}
                initialTotal={catalogResult.count || 0}
                initialSearchMeta={catalogResult.searchMeta}
                initialFacets={facets}
                initialPage={page}
                productDetails={productDetails}
                topSellerIds={topSellerIds}
                rankedIds={rankedIds}
                seoContent={seoContent}
                alertSignup={<CatalogAlertSignup team={entity?.key === 'equipo' ? { slug: entity.slug, name: entity.name } : null} />}
                routeTeam={entity?.key === 'equipo' ? { slug: entity.slug, name: entity.name, isShoe: entity.isShoe } : null}
            />
        </Suspense>
        </>
    );
}

/** Top 5 productos más vendidos (para la insignia "TOP"). */
async function getTopSellerIds(): Promise<string[]> {
    try {
        const { data: salesData } = await createAdminClient()
            .from('order_items')
            .select('product_id, orders!inner(archived_at)')
            .is('orders.archived_at', null)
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
 * Redirige rutas cortas (/ligas/{liga}, /camisetas/{equipo}) a su ruta canónica
 * dentro de la jerarquía categoría → liga → equipo cuando hay productos activos en ella:
 *   /ligas/premier-league     → 301 → /categorias/futbol/premier-league
 *   /camisetas/arsenal        → 301 → /categorias/futbol/premier-league/arsenal
 * Si la entidad no tiene categoría o liga con productos activos, se queda donde está (nunca vacía).
 */
function redirectEntityToCanonical(entity: CatalogEntity, values: CatalogUrlValues) {
    if (entity.key === 'equipo' && isPathSlug(entity.leagueSlug)) {
        permanentRedirect(
            buildCatalogHref({
                ...values,
                categoria: values.categoria || entity.categorySlug,
                liga: values.liga || entity.leagueSlug,
            })
        );
    }
    if (entity.key === 'liga' && isPathSlug(entity.categorySlug)) {
        permanentRedirect(
            buildCatalogHref({
                ...values,
                categoria: values.categoria || entity.categorySlug,
            })
        );
    }
}

/** Un equipo que se llama igual que su liga (una escudería) no tiene página aparte. */
function redirectIfSameAsLeague(team: CatalogEntity, league: CatalogEntity, values: CatalogUrlValues) {
    if (team.slug === league.slug) permanentRedirect(buildCatalogHref({ ...values, liga: league.slug, equipo: team.slug }));
}

// ─────────────── Fábrica de páginas limpias por tipo ───────────────

interface EntityPageProps {
    params: { slug: string } | Promise<{ slug: string }>;
    searchParams: RawSearchParams;
}

/**
 * Crea `generateMetadata` y la página para una ruta limpia (/categorias/[slug], /ligas/[slug], …).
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
        const values = await readCatalogValues(searchParams, { [key]: entity.slug });
        redirectEntityToCanonical(entity, values);
        return buildEntityMetadata(entity, values);
    }

    async function EntityPage({ params, searchParams }: EntityPageProps) {
        const entity = await resolve(params);
        if (!entity) notFound();
        const values = await readCatalogValues(searchParams, { [key]: entity.slug });
        redirectEntityToCanonical(entity, values);
        return <CatalogPageView values={values} entity={entity} />;
    }

    return { generateMetadata, EntityPage };
}

// ─────────── Liga dentro de categoría: /categorias/[slug]/[liga] ───────────

interface LeagueInCategoryPageProps {
    params: { slug: string; liga: string } | Promise<{ slug: string; liga: string }>;
    searchParams: RawSearchParams;
}

export function createLeagueInCategoryPage() {
    async function resolve(params: LeagueInCategoryPageProps['params']) {
        const { slug, liga } = await Promise.resolve(params);
        const [category, league] = await Promise.all([
            getCatalogEntity('categoria', decodeURIComponent(slug)),
            getCatalogEntity('liga', decodeURIComponent(liga)),
        ]);
        return category && league ? { category, league } : null;
    }

    async function generateMetadata({ params, searchParams }: LeagueInCategoryPageProps): Promise<Metadata> {
        const resolved = await resolve(params);
        if (!resolved) notFound();
        return buildEntityMetadata(resolved.league, await readCatalogValues(searchParams));
    }

    async function LeagueInCategoryPage({ params, searchParams }: LeagueInCategoryPageProps) {
        const resolved = await resolve(params);
        if (!resolved) notFound();
        const values = await readCatalogValues(searchParams, {
            categoria: resolved.category.slug,
            liga: resolved.league.slug,
        });
        return <CatalogPageView values={values} entity={resolved.league} />;
    }

    return { generateMetadata, LeagueInCategoryPage };
}

// ─────────── Equipo en categoría + liga: /categorias/[slug]/[liga]/[equipo] ───────────

interface TeamInCategoryLeaguePageProps {
    params: { slug: string; liga: string; equipo: string } | Promise<{ slug: string; liga: string; equipo: string }>;
    searchParams: RawSearchParams;
}

export function createTeamInCategoryLeaguePage() {
    async function resolve(params: TeamInCategoryLeaguePageProps['params']) {
        const { slug, liga, equipo } = await Promise.resolve(params);
        const [category, league, team] = await Promise.all([
            getCatalogEntity('categoria', decodeURIComponent(slug)),
            getCatalogEntity('liga', decodeURIComponent(liga)),
            getCatalogEntity('equipo', decodeURIComponent(equipo)),
        ]);
        return category && league && team ? { category, league, team } : null;
    }

    async function generateMetadata({ params, searchParams }: TeamInCategoryLeaguePageProps): Promise<Metadata> {
        const resolved = await resolve(params);
        if (!resolved) notFound();
        const values = await readCatalogValues(searchParams, { categoria: resolved.category.slug });
        redirectIfSameAsLeague(resolved.team, resolved.league, values);
        return buildEntityMetadata(resolved.team, values);
    }

    async function TeamInCategoryLeaguePage({ params, searchParams }: TeamInCategoryLeaguePageProps) {
        const resolved = await resolve(params);
        if (!resolved) notFound();
        const values = await readCatalogValues(searchParams, {
            categoria: resolved.category.slug,
            liga: resolved.league.slug,
            equipo: resolved.team.slug,
        });
        redirectIfSameAsLeague(resolved.team, resolved.league, values);
        return <CatalogPageView values={values} entity={resolved.team} />;
    }

    return { generateMetadata, TeamInCategoryLeaguePage };
}

// ─────────── Equipo dentro de una liga (sin categoría): /ligas/[slug]/[equipo] ───────────

interface TeamInLeaguePageProps {
    params: { slug: string; equipo: string } | Promise<{ slug: string; equipo: string }>;
    searchParams: RawSearchParams;
}

/**
 * Página de un equipo navegando dentro de una liga sin categoría.
 * Si tanto la liga como el equipo pertenecen a la misma categoría con productos activos,
 * redirige 301 a /categorias/{cat}/{liga}/{equipo}.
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

    function redirectIfCategorized(
        resolved: { league: CatalogEntity; team: CatalogEntity },
        values: CatalogUrlValues
    ) {
        if (
            isPathSlug(resolved.league.categorySlug) &&
            resolved.team.categorySlug === resolved.league.categorySlug
        ) {
            permanentRedirect(
                buildCatalogHref({
                    ...values,
                    categoria: resolved.league.categorySlug,
                    liga: resolved.league.slug,
                    equipo: resolved.team.slug,
                })
            );
        }
    }

    async function generateMetadata({ params, searchParams }: TeamInLeaguePageProps): Promise<Metadata> {
        const resolved = await resolve(params);
        if (!resolved) notFound();
        const values = await readCatalogValues(searchParams, {
            liga: resolved.league.slug,
            equipo: resolved.team.slug,
        });
        redirectIfCategorized(resolved, values);
        redirectIfSameAsLeague(resolved.team, resolved.league, values);
        return buildEntityMetadata(resolved.team, values);
    }

    async function TeamInLeaguePage({ params, searchParams }: TeamInLeaguePageProps) {
        const resolved = await resolve(params);
        if (!resolved) notFound();
        const values = await readCatalogValues(searchParams, {
            liga: resolved.league.slug,
            equipo: resolved.team.slug,
        });
        redirectIfCategorized(resolved, values);
        redirectIfSameAsLeague(resolved.team, resolved.league, values);
        return <CatalogPageView values={values} entity={resolved.team} />;
    }

    return { generateMetadata, TeamInLeaguePage };
}
