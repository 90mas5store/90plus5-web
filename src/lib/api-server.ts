
import { createClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { Product, Brand, Config, SupabaseRawProduct, SpecialBanner } from "./types";
import { getLeagueLogoUrl } from "./leagueLogos";
import { SITE_URL } from "./config/site";
import { LOCKERS_PER_ROOM, bannerHref, toLockerScene, toLockerShirt, type LockerRoomScene, type LockerShirt } from "./hero/lockerRoom";
import { getCutoutRatio } from "./images/cutout.server";
import { pickVaried } from "./products/variety";
import { entityMatches, resolveCatalogUrl } from "./seo/catalogRoutes";

// ✅ Cliente seguro para Server Components (solo necesita URL + ANON KEY para datos públicos)
const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

/**
 * 🔄 Adaptador de datos de Supabase a nuestra interfaz Product
 * (Duplicado intencionalmente para evitar importar dependencias de cliente desde lib/api.ts)
 */
function adaptSupabaseProductToProduct(raw: SupabaseRawProduct): Product {
    const variants = raw.product_variants || [];

    const basePrice =
        variants.length > 0
            ? Math.min(...variants.filter(v => v.active).map(v => v.price))
            : 0;

    const teams = Array.isArray(raw.teams) ? raw.teams[0] : raw.teams;
    const brand = Array.isArray(raw.brands) ? raw.brands[0] : raw.brands ?? null;

    return {
        id: raw.id,
        slug: raw.slug,
        equipo: teams?.name ?? "",
        logoEquipo: teams?.logo_url ?? undefined,
        modelo: raw.name,
        precio: basePrice,
        imagen: raw.image_url,
        destacado: raw.featured ?? false,
        allows_customization: raw.allows_customization ?? false,
        team_id: raw.team_id,
        category_id: raw.category_id,
        league_id: raw.league_id,
        league_ids: raw.product_leagues?.map(pl => pl.league_id) || (raw.league_id ? [raw.league_id] : []),
        brand_id: raw.brand_id ?? null,
        brand_name: brand?.name ?? null,
        brand_logo: brand?.logo_url ?? null,
        sort_order: raw.sort_order || 0,
        trending_until: raw.trending_until || null,
        season: raw.season || undefined,
        product_variants: variants.map(v => ({
            id: v.id,
            version: v.version,
            price: v.price,
            active: v.active,
            original_price: v.original_price,
            active_original_price: v.active_original_price
        })),
    };
}

const COMMON_PRODUCT_SELECT = `
    id,
    name,
    slug,
    image_url,
    featured,
    sort_order,
    team_id,
    category_id,
    league_id,
    brand_id,
    trending_until,
    season,
    allows_customization,
    teams(
        id,
        name,
        logo_url
    ),
    brands(
        name,
        slug,
        logo_url
    ),
    product_variants(
        id,
        version,
        price,
        active,
        original_price,
        active_original_price
    ),
    product_leagues(
        league_id
    )
`;

/** ⭐ Obtener productos destacados (Server Side) - USA SORT_ORDER MANUAL */
export async function getFeaturedServer(): Promise<Product[]> {
    const { data, error } = await supabase
        .from("products")
        .select(COMMON_PRODUCT_SELECT)
        .eq("active", true)
        .is("deleted_at", null)
        .eq("featured", true)
        .order("sort_order", { ascending: true });

    if (error) {
        console.error("Error fetching featured from Supabase (Server):", error);
        return [];
    }

    return data.map(adaptSupabaseProductToProduct);
}

/** 🔥 Obtener productos más vendidos basados en compras reales (Server Side) */
export async function getBestSellersServer(): Promise<Product[]> {
    try {
        // order_items no es legible con la clave pública (RLS): se cuentan solo IDs, en el servidor
        const { data: salesData } = await createAdminClient()
            .from("order_items")
            .select("product_id, orders!inner(archived_at)")
            .is("orders.archived_at", null)
            .not("product_id", "is", null);

        const counts = new Map<string, number>();
        for (const row of salesData || []) {
            if (row.product_id) {
                counts.set(row.product_id, (counts.get(row.product_id) || 0) + 1);
            }
        }

        const topIds = [...counts.entries()]
            .sort((a, b) => b[1] - a[1])
            // Margen para alternar equipos y no repetir camisas entre filas
            .slice(0, 40)
            .map(([id]) => id);

        if (topIds.length === 0) {
            return getFeaturedServer();
        }

        const { data, error } = await supabase
            .from("products")
            .select(COMMON_PRODUCT_SELECT)
            .in("id", topIds)
            .eq("active", true)
            .is("deleted_at", null);

        if (error || !data) return [];

        const adapted = data.map(adaptSupabaseProductToProduct);
        adapted.sort((a, b) => topIds.indexOf(a.id) - topIds.indexOf(b.id));
        return adapted;
    } catch (err) {
        console.error("Error fetching best sellers:", err);
        return [];
    }
}

/** 🆕 Obtener novedades / recién agregados (Server Side) */
export async function getNewArrivalsServer(): Promise<Product[]> {
    try {
        const { data, error } = await supabase
            .from("products")
            .select(COMMON_PRODUCT_SELECT)
            .eq("active", true)
            .is("deleted_at", null)
            .order("created_at", { ascending: false })
            .limit(40);

        if (error || !data) return [];
        return data.map(adaptSupabaseProductToProduct);
    } catch (err) {
        console.error("Error fetching new arrivals:", err);
        return [];
    }
}

/** ⚙️ Obtener configuración global (Server Side) */
export async function getConfigServer(): Promise<Config> {
    const [
        { data: categories, error: catError },
        { data: leagues, error: leagueError },
    ] = await Promise.all([
        supabase
            .from("categories")
            .select("id,name,slug,order_index,icon_url")
            .eq("active", true)
            .order("order_index", { ascending: true }),

        supabase
            .from("leagues")
            .select("id,name,slug,image_url,category_id,active")
            .eq("active", true)
            .order("sort_order", { ascending: true }),
    ]);

    if (catError) {
        console.error("Error fetching categories:", catError);
    }

    if (leagueError) {
        console.warn("Error fetching leagues (using fallback):", leagueError);
    }

    const adaptedCategorias = (categories ?? []).map((cat: Record<string, unknown>) => ({
        id: cat.id,
        nombre: cat.name,
        slug: cat.slug,
        order: cat.order_index,
        icon_url: cat.icon_url,
        hero_image_position_desktop: (cat.hero_image_position_desktop as string) || "50% 40%",
        hero_image_position_mobile: (cat.hero_image_position_mobile as string) || "50% 50%",
    }));

    const adaptedLigas = (leagues ?? []).map((league: Record<string, unknown>) => ({
        id: league.id,
        nombre: league.name,
        slug: league.slug,
        imagen: getLeagueLogoUrl(league.slug as string, league.name as string, league.image_url as string),
        category_id: league.category_id,
        active: (league.active as boolean) ?? true,
        show_in_home: true,
        show_on_home: true,
        hero_image_position_desktop: (league.hero_image_position_desktop as string) || "50% 40%",
        hero_image_position_mobile: (league.hero_image_position_mobile as string) || "50% 50%",
    }));

    const { data: brands, error: brandError } = await supabase
        .from("brands")
        .select("id, name, slug, logo_url, sort_order")
        .eq("active", true)
        .is("deleted_at", null)
        .order("sort_order", { ascending: true });

    if (brandError) {
        console.error("Error fetching brands:", brandError);
    }

    const adaptedMarcas: Brand[] = (brands ?? []).map((b: Record<string, unknown>) => ({
        id: b.id as string,
        name: b.name as string,
        slug: b.slug as string,
        logo_url: (b.logo_url as string) ?? null,
        sort_order: (b.sort_order as number) ?? 0,
    }));

    return {
        categorias: adaptedCategorias,
        ligas: adaptedLigas,
        marcas: adaptedMarcas,
    } as Config;
}

/** 🏆 Obtener Special Banners / Eventos (Server Side) */
export async function getSpecialBannersServer(): Promise<SpecialBanner[]> {
    const { data, error } = await supabase
        .from("special_banners")
        .select("id, title, subtitle, link_url, background_image_url, background_video_url, logo_url, decoration_image_url, badge_primary_text, badge_secondary_text, badge_secondary_icon, button_text, slug, image_position_desktop, image_position_mobile")
        .eq("active", true)
        .order("sort_order", { ascending: true });

    if (error) {
        console.error("Error fetching special banners:", error);
        return [];
    }

    return (data || []) as SpecialBanner[];
}

/** 🏆 Obtener Special Banner y su colección de productos por slug (Server Side) */
export async function getSpecialBannerCollectionServer(slug: string): Promise<{
    banner: SpecialBanner | null;
    products: Product[];
}> {
    try {
        let banner: Record<string, unknown> | null = null;

        // 1. Intentar buscar por slug
        const { data: bySlug, error: slugErr } = await supabase
            .from("special_banners")
            .select("id, title, subtitle, link_url, background_image_url, background_video_url, logo_url, decoration_image_url, badge_primary_text, badge_secondary_text, badge_secondary_icon, button_text, slug, active, image_position_desktop, image_position_mobile")
            .eq("slug", slug)
            .maybeSingle();

        if (bySlug) {
            banner = bySlug;
        } else if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(slug)) {
            // Fallback por ID UUID
            const { data: byId } = await supabase
                .from("special_banners")
                .select("id, title, subtitle, link_url, background_image_url, background_video_url, logo_url, decoration_image_url, badge_primary_text, badge_secondary_text, badge_secondary_icon, button_text, slug, active, image_position_desktop, image_position_mobile")
                .eq("id", slug)
                .maybeSingle();
            banner = byId;
        }

        if (!banner || banner.active === false) {
            return { banner: null, products: [] };
        }

        // 2. Obtener los productos vinculados en special_banner_products ordenados por sort_order
        const { data: relations, error: relError } = await supabase
            .from("special_banner_products")
            .select("product_id, sort_order")
            .eq("banner_id", banner.id)
            .order("sort_order", { ascending: true });

        if (relError || !relations || relations.length === 0) {
            return {
                banner: {
                    ...(banner as unknown as SpecialBanner),
                    product_count: 0,
                },
                products: [],
            };
        }

        const productIds = relations.map((r: { product_id: string }) => r.product_id);
        const { data: rawProducts, error: prodError } = await supabase
            .from("products")
            .select(COMMON_PRODUCT_SELECT)
            .in("id", productIds)
            .eq("active", true)
            .is("deleted_at", null);

        if (prodError || !rawProducts) {
            return {
                banner: {
                    ...(banner as unknown as SpecialBanner),
                    product_count: 0,
                },
                products: [],
            };
        }

        // Mapear y ordenar exactamente según sort_order de special_banner_products
        const adapted = (rawProducts as unknown as SupabaseRawProduct[]).map(adaptSupabaseProductToProduct);
        const orderMap = new Map(relations.map((r: { product_id: string; sort_order: number }, idx: number) => [r.product_id, r.sort_order ?? idx]));
        adapted.sort((a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0));

        return {
            banner: {
                ...(banner as unknown as SpecialBanner),
                product_count: adapted.length,
            },
            products: adapted,
        };
    } catch (e) {
        console.error("Error fetching special banner collection:", e);
        return { banner: null, products: [] };
    }
}

/** De qué tabla sale el id de cada filtro del catálogo, y en qué columna del producto está. */
const LINK_FILTERS = [
    { key: "equipo", table: "teams", column: "team_id" },
    { key: "liga", table: "leagues", column: "league_id" },
    { key: "marca", table: "brands", column: "brand_id" },
    { key: "categoria", table: "categories", column: "category_id" },
] as const;

/** Camisas que muestra un enlace del catálogo ("/catalogo?liga=…", "/categorias/…"). */
async function getProductsByCatalogLink(link: string): Promise<Product[]> {
    const url = new URL(link, SITE_URL);
    const values = resolveCatalogUrl(url.pathname, url.searchParams);
    const filter = LINK_FILTERS.find(({ key }) => values[key]);
    if (!filter) return [];

    const { data: entities } = await supabase.from(filter.table).select("id, name, slug");
    const entity = entities?.find((row) => entityMatches(row, values[filter.key]));
    if (!entity) return [];

    // Un producto puede estar en varias ligas además de la suya
    const { data: extra } = filter.key === "liga"
        ? await supabase.from("product_leagues").select("product_id").eq("league_id", entity.id)
        : { data: null };
    const own = `${filter.column}.eq.${entity.id}`;
    const { data } = await supabase
        .from("products")
        .select(COMMON_PRODUCT_SELECT)
        .or(extra?.length ? `${own},id.in.(${extra.map((row) => row.product_id).join(",")})` : own)
        .eq("active", true)
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .limit(60);
    return (data || []).map(adaptSupabaseProductToProduct);
}

/** Fotos que se analizan a la vez: las ya vistas salen de la caché. */
const CUTOUT_BATCH = 6;

/** Las camisas que se pueden colgar en el hero (su foto se puede mostrar sin fondo), en su orden. */
export async function hangShirts(products: Product[]): Promise<LockerShirt[]> {
    const shirts: LockerShirt[] = [];
    for (let i = 0; i < products.length && shirts.length < LOCKERS_PER_ROOM; i += CUTOUT_BATCH) {
        const batch = products.slice(i, i + CUTOUT_BATCH);
        const ratios = await Promise.all(batch.map((product) => getCutoutRatio(product.imagen)));
        batch.forEach((product, index) => {
            const ratio = ratios[index];
            if (ratio) shirts.push(toLockerShirt(product, ratio));
        });
    }
    return shirts.slice(0, LOCKERS_PER_ROOM);
}

/** 👕 Colecciones del hero: las colecciones activas con sus camisas, o las del enlace si no eligieron ninguna. */
export async function getLockerScenesServer(featured: Product[]): Promise<LockerRoomScene[]> {
    const banners = await getSpecialBannersServer();
    return Promise.all(
        banners.map(async (banner) => {
            const chosen = banner.slug ? (await getSpecialBannerCollectionServer(banner.slug)).products : [];
            const linked = chosen.length > 0 ? [] : await getProductsByCatalogLink(bannerHref(banner)).catch(() => []);
            // Las elegidas a mano respetan su orden; las automáticas alternan equipos
            const candidates = chosen.length > 0 ? chosen : pickVaried(linked.length > 0 ? linked : featured, LOCKERS_PER_ROOM * 2, 3);
            return toLockerScene(banner, await hangShirts(candidates));
        })
    );
}
