import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import ProductoPersonalizar from '@/components/product/ProductoPersonalizar';
import Breadcrumb from '@/components/ui/Breadcrumb';
import { adaptSupabaseProductToProduct } from '@/lib/api';
import { SupabaseRawProduct } from '@/lib/types';
import { Metadata } from 'next';
import { buildMetadata } from '@/lib/seo/buildMetadata';
import {
    catalogPathFor,
    leaguePathFor,
    normalizePathSlug,
    slugifyName,
    teamPathFor,
} from '@/lib/seo/catalogRoutes';
import {
    buildProductJsonLd,
    buildBreadcrumbJsonLd,
    JsonLdProductInput,
    type BreadcrumbTrailItem,
} from '@/lib/seo/productJsonLd';
import { SiblingColorOption } from '@/types/productCustomizer';
import { isShoeProduct } from '@/lib/utils/shoeSizes';

// ISR: revalidate every hour, unknown slugs served on-demand and cached
export const revalidate = 3600;
export const dynamicParams = true;

// Regex to detect if the slug is actually a UUID (Legacy URL support)
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Props = {
    params: { slug: string };
};

type SupabaseProduct = JsonLdProductInput & {
    team_id: string | null;
    league_id: string | null;
    category_id: string | null;
    brand_id: string | null;
    gender?: string | null;
    allows_customization?: boolean;
    trending_until?: string | null;
    model_group?: string | null;
    color_name?: string | null;
    color_hex?: string | null;
    sibling_colors?: SiblingColorOption[] | null;
    categories?: { name: string; slug?: string | null } | null;
};

// Pre-generate the 30 most popular (featured) product pages at build time
export async function generateStaticParams(): Promise<{ slug: string }[]> {
    const supabase = createAdminClient();
    const { data } = await supabase
        .from('products')
        .select('slug')
        .eq('active', true)
        .eq('featured', true)
        .order('created_at', { ascending: false })
        .limit(30);

    return (data || [])
        .filter((p): p is { slug: string } => typeof p.slug === 'string')
        .map((p) => ({ slug: p.slug }));
}

// 🛠️ Helper to fetch product data (Reusable for metadata & page)
async function getProduct(slug: string): Promise<SupabaseProduct | { redirect: string } | null> {
    const supabase = await createClient();

    // 1. Legacy UUID Redirect Logic
    if (UUID_REGEX.test(slug)) {
        const { data } = await supabase.from('products').select('slug').eq('id', slug).single();
        if (data?.slug) return { redirect: `/producto/${data.slug}` };
        return null;
    }

    // 2. Fetch Product with URL Decoding & Candidate Slug Handling
    let decodedSlug = slug;
    try {
        decodedSlug = decodeURIComponent(slug);
    } catch {
        decodedSlug = slug;
    }

    const sanitizeSlug = (s: string) =>
        (s || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/\p{Diacritic}/gu, '')
            .replace(/ñ/g, 'n')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '');

    const candidates = Array.from(
        new Set([slug, decodedSlug, sanitizeSlug(slug), sanitizeSlug(decodedSlug)])
    ).filter(Boolean);

    // Consulta con soporte de model_group/color + fallback seguro si la migración aún no corre
    let productRow: Record<string, unknown> | null = null;

    const fullQuery = await supabase
        .from('products')
        .select(`
            id, name, slug, description, image_url, team_id, league_id, category_id, brand_id, season, gender, allows_customization, trending_until,
            model_group, color_name, color_hex,
            teams (name, slug, logo_url),
            brands (name, slug, logo_url),
            categories (name, slug),
            product_variants (version, price, original_price, active_original_price, active),
            product_images (id, image_url, sort_order)
        `)
        .in('slug', candidates)
        .eq('active', true)
        .limit(1);

    if (fullQuery.error) {
        const legacyQuery = await supabase
            .from('products')
            .select(`
                id, name, slug, description, image_url, team_id, league_id, category_id, brand_id, season, gender, allows_customization, trending_until,
                teams (name, slug, logo_url),
                brands (name, slug, logo_url),
                categories (name, slug),
                product_variants (version, price, original_price, active_original_price, active),
                product_images (id, image_url, sort_order)
            `)
            .in('slug', candidates)
            .eq('active', true)
            .limit(1);

        productRow =
            legacyQuery.data && legacyQuery.data.length > 0
                ? (legacyQuery.data[0] as unknown as Record<string, unknown>)
                : null;
    } else {
        productRow =
            fullQuery.data && fullQuery.data.length > 0
                ? (fullQuery.data[0] as unknown as Record<string, unknown>)
                : null;
    }

    if (!productRow) return null;

    const rawTeams = productRow.teams as { name: string; slug?: string | null; logo_url?: string } | { name: string; slug?: string | null; logo_url?: string }[] | null;
    const rawBrands = productRow.brands as { name: string; slug?: string; logo_url?: string | null } | { name: string; slug?: string; logo_url?: string | null }[] | null;
    const rawCategories = productRow.categories as { name: string; slug?: string | null } | { name: string; slug?: string | null }[] | null;

    const teams = Array.isArray(rawTeams) ? rawTeams[0] : rawTeams;
    const brands = Array.isArray(rawBrands) ? rawBrands[0] : rawBrands;
    const categories = Array.isArray(rawCategories) ? rawCategories[0] : rawCategories;

    const modelGroup = (productRow.model_group as string | null) ?? null;
    let siblingColors: SiblingColorOption[] | null = null;

    if (modelGroup && modelGroup.trim().length > 0) {
        const { data: siblingsData } = await supabase
            .from('products')
            .select('id, slug, name, image_url, color_name, color_hex, sort_order, created_at')
            .eq('model_group', modelGroup.trim())
            .eq('active', true)
            .order('sort_order', { ascending: true })
            .order('created_at', { ascending: true });

        if (siblingsData && siblingsData.length > 0) {
            siblingColors = siblingsData
                .filter((s) => Boolean(s.slug))
                .map((s) => ({
                    id: s.id as string,
                    slug: s.slug as string,
                    name: s.name as string,
                    image_url: (s.image_url as string | null) ?? null,
                    color_name: (s.color_name as string | null) ?? null,
                    color_hex: (s.color_hex as string | null) ?? null,
                }));
        }
    }

    const variants = (productRow.product_variants as JsonLdProductInput['variants']) ?? null;

    return {
        id: productRow.id as string,
        name: productRow.name as string,
        slug: (productRow.slug as string) || slug,
        description: (productRow.description as string | null) ?? null,
        image_url: (productRow.image_url as string | null) ?? null,
        team_id: (productRow.team_id as string | null) ?? null,
        league_id: (productRow.league_id as string | null) ?? null,
        category_id: (productRow.category_id as string | null) ?? null,
        brand_id: (productRow.brand_id as string | null) ?? null,
        season: (productRow.season as string | null) ?? null,
        gender: (productRow.gender as string | null) ?? null,
        model_group: modelGroup,
        color_name: (productRow.color_name as string | null) ?? null,
        color_hex: (productRow.color_hex as string | null) ?? null,
        sibling_colors: siblingColors,
        teams: teams ? { name: teams.name, slug: teams.slug ?? null, logo_url: teams.logo_url ?? '' } : null,
        brands: brands
            ? { name: brands.name, slug: brands.slug ?? '', logo_url: brands.logo_url ?? null }
            : null,
        categories: categories ? { name: categories.name, slug: categories.slug ?? null } : null,
        product_variants: variants,
        variants,
        product_images: (productRow.product_images ?? null) as
            | { id: string; image_url: string; sort_order: number }[]
            | null,
        allows_customization: (productRow.allows_customization as boolean | undefined) ?? true,
        trending_until: (productRow.trending_until as string | null) ?? null,
    };
}

type LeagueRef = { name: string; slug: string | null };

/** Liga del producto: la del equipo (su URL canónica) o, si no tiene equipo/liga, la del producto. */
async function getProductLeague(product: SupabaseProduct): Promise<LeagueRef | null> {
    try {
        const supabase = await createClient();
        if (product.team_id) {
            const { data } = await supabase.from('teams').select('leagues(name, slug)').eq('id', product.team_id).maybeSingle();
            const raw = (data as { leagues?: LeagueRef | LeagueRef[] | null } | null)?.leagues;
            const league = Array.isArray(raw) ? raw[0] : raw;
            if (league?.name) return { name: league.name, slug: league.slug ?? null };
        }
        if (product.league_id) {
            const { data } = await supabase.from('leagues').select('name, slug').eq('id', product.league_id).maybeSingle();
            if (data?.name) return { name: data.name, slug: data.slug ?? null };
        }
    } catch {
        // Sin liga: el breadcrumb cae a la categoría
    }
    return null;
}

/** Trail del breadcrumb (sin "Inicio", que lo pone el componente/JSON-LD). */
function buildProductTrail(product: SupabaseProduct, league: LeagueRef | null, isShoe: boolean): BreadcrumbTrailItem[] {
    const trail: BreadcrumbTrailItem[] = [];
    const category = product.categories;
    const catSlug = normalizePathSlug(category?.slug);
    const leagueSlug = normalizePathSlug(league?.slug);
    const teamSlug = normalizePathSlug(product.teams?.slug) ?? slugifyName(product.teams?.name);
    const brandSlug = normalizePathSlug(product.brands?.slug) ?? slugifyName(product.brands?.name);

    const categoryCrumb = category?.name
        ? { label: category.name, href: catSlug ? catalogPathFor('categoria', catSlug) : '/catalogo' }
        : null;

    if (isShoe) {
        trail.push(categoryCrumb ?? { label: 'Tenis', href: '/catalogo' });
        if (product.brands?.name && brandSlug) {
            trail.push({ label: product.brands.name, href: catalogPathFor('marca', brandSlug) });
        }
    } else {
        // Jerarquía natural: Categoría › Liga › Equipo › Producto
        if (categoryCrumb) trail.push(categoryCrumb);
        else if (!leagueSlug) trail.push({ label: 'Catálogo', href: '/catalogo' });

        if (league && leagueSlug) {
            trail.push({ label: league.name, href: leaguePathFor(leagueSlug, catSlug) });
        }

        if (product.teams?.name && teamSlug) {
            trail.push({ label: product.teams.name, href: teamPathFor(teamSlug, leagueSlug, catSlug) });
        } else if (product.brands?.name && brandSlug) {
            trail.push({ label: product.brands.name, href: catalogPathFor('marca', brandSlug) });
        }
    }

    // Niveles intermedios sin página propia no aportan: se quitan (el último siempre es el producto)
    return [...trail.filter((t) => Boolean(t.href)), { label: product.name }];
}

// SEO 🚀: Dynamic Metadata
export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const data = await getProduct(params.slug);

    if (!data || 'redirect' in data) return { title: 'Producto no encontrado' };

    const displayName = data.teams?.name || data.brands?.name || 'Catálogo Oficial';
    const colorSuffix =
        data.color_name && !data.name.toLowerCase().includes(data.color_name.toLowerCase())
            ? ` (${data.color_name})`
            : '';

    const title = `${displayName} - ${data.name}${colorSuffix}`;
    const description =
        data.description ||
        `Compra ${data.name}${colorSuffix} de ${displayName} al mejor precio. Envíos a todo Honduras.`;

    // La foto del producto es la imagen al compartir; si no hay, buildMetadata usa la OG por defecto
    return buildMetadata({
        title,
        description,
        path: `/producto/${params.slug}`,
        images: [data.image_url ? { url: data.image_url, alt: `${displayName} ${data.name}` } : null],
    });
}

export default async function ProductoPage({ params }: Props) {
    const result = await getProduct(params.slug);
    const supabase = await createClient();

    if (!result) notFound();

    if ('redirect' in result && result.redirect) {
        redirect(result.redirect);
    }

    const productData = result as SupabaseProduct;
    const siblingIds = (productData.sibling_colors || []).map((s) => s.id);
    const excludeIds = Array.from(new Set([productData.id, ...siblingIds]));

    // 🔄 Fetch Productos Relacionados — excluyendo hermanos del mismo modelo para mostrar variedad real
    let relatedBase = supabase
        .from('products')
        .select(`
            id, name, slug, image_url, featured, allows_customization,
            team_id, category_id, league_id, brand_id,
            teams (name, logo_url),
            brands (name, slug, logo_url),
            product_variants (version, price, active, original_price, active_original_price)
        `)
        .eq('active', true)
        .order('featured', { ascending: false })
        .limit(4);

    if (excludeIds.length === 1) {
        relatedBase = relatedBase.neq('id', productData.id);
    } else {
        relatedBase = relatedBase.not('id', 'in', `(${excludeIds.join(',')})`);
    }

    const filterField = productData.brand_id
        ? 'brand_id'
        : productData.league_id
        ? 'league_id'
        : 'category_id';
    const filterValue = productData.brand_id ?? productData.league_id ?? productData.category_id;

    const { data: relatedRaw } = filterValue
        ? await relatedBase.eq(filterField, filterValue)
        : await relatedBase;

    const relatedProducts = ((relatedRaw as SupabaseRawProduct[] | null) || []).map(
        adaptSupabaseProductToProduct
    );

    // 🧭 Breadcrumb (visible + JSON-LD salen del mismo trail):
    //   Camisetas: Inicio › Liga › Equipo › Producto  (o Categoría si no hay liga)
    //   Tenis/marca: Inicio › Categoría › Marca › Producto
    // Enlaza a las páginas limpias /ligas, /camisetas, /marcas y /categorias (enlazado interno SEO).
    const isShoe = isShoeProduct({
        categoryName: productData.categories?.name,
        categorySlug: productData.categories?.slug,
        productName: productData.name,
    });
    const league = isShoe ? null : await getProductLeague(productData);
    const breadcrumbItems = buildProductTrail(productData, league, isShoe);

    // 🧠 Structured Data (JSON-LD) for Google Rich Results
    const productJsonLd = buildProductJsonLd(productData, params.slug);
    const breadcrumbJsonLd = buildBreadcrumbJsonLd(breadcrumbItems, `/producto/${productData.slug || params.slug}`);

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
            />
            <ProductoPersonalizar
                product={productData}
                breadcrumb={<Breadcrumb items={breadcrumbItems} />}
                initialRelated={relatedProducts}
            />
        </>
    );
}
