import { SITE_URL, SITE_CONFIG } from '@/lib/config/site';
import { shareImageUrl } from '@/lib/images/shareImage';
import { buildProductDescription, buildProductSeoName } from '@/lib/seo/productCopy';
import type { OrderPolicy } from '@/lib/config/orderPolicy';

/** Parámetros de las ofertas en datos estructurados (una sola fuente). */
export const SCHEMA_OFFER = {
    /** Toda la tienda vende bajo pedido: los productos se encargan y llegan después. */
    availability: 'https://schema.org/PreOrder',
    itemCondition: 'https://schema.org/NewCondition',
    /** Vigencia declarada de un precio rebajado. */
    saleValidityDays: 30,
} as const;

export interface JsonLdProductInput {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    image_url: string | null;
    season?: string | null;
    model_group?: string | null;
    color_name?: string | null;
    teams: { name: string; slug?: string | null; logo_url: string } | null;
    brands: { name: string; slug: string; logo_url?: string | null } | null;
    gender?: string | null;
    allows_customization?: boolean;
    categories: { name: string; slug?: string | null } | null;
    product_images: { id: string; image_url: string; sort_order: number }[] | null;
    product_variants: Array<{
        version: string;
        price: number;
        original_price: number | null;
        active_original_price: boolean | null;
        active: boolean;
    }> | null;
    variants: Array<{
        version: string;
        price: number;
        original_price: number | null;
        active_original_price: boolean | null;
        active: boolean;
    }> | null;
}

export function buildProductJsonLd(product: JsonLdProductInput, slug: string, policy: OrderPolicy) {
    const productUrl = `${SITE_URL}/producto/${slug}`;
    const activeVariants = product.variants?.filter((v) => v.active) ?? [];
    const price = activeVariants[0]?.price ?? product.variants?.[0]?.price ?? 0;

    const teamName = product.teams?.name || product.brands?.name || 'Catálogo';
    const categoryName = product.categories?.name || null;

    // Galería: imagen principal + product_images ordenadas
    const galleryImages = [
        ...(product.image_url ? [product.image_url] : []),
        ...(product.product_images ?? [])
            .sort((a, b) => a.sort_order - b.sort_order)
            .map((img) => img.image_url)
            .filter((url) => url !== product.image_url),
    ].map(shareImageUrl);

    // Base común de cada oferta. Venta bajo pedido → PreOrder (no InStock).
    const baseOffer = {
        '@type': 'Offer',
        url: productUrl,
        priceCurrency: SITE_CONFIG.currency,
        availability: SCHEMA_OFFER.availability,
        itemCondition: SCHEMA_OFFER.itemCondition,
        areaServed: { '@type': 'Country', name: SITE_CONFIG.country },
        seller: {
            '@type': 'Organization',
            name: SITE_CONFIG.name,
            url: SITE_URL,
        },
    };

    // Múltiples ofertas estructuradas por cada variante activa
    const offers =
        activeVariants.length > 0
            ? activeVariants.map((v) => {
                  const versionLabel = /jugador|player/i.test(v.version || '')
                      ? 'Versión Jugador'
                      : /aficionado|fan/i.test(v.version || '')
                      ? 'Versión Aficionado'
                      : 'Versión estándar';

                  return {
                      ...baseOffer,
                      name: `${product.name} — ${versionLabel}`,
                      price: v.price,
                      ...(v.original_price && v.active_original_price
                          ? {
                                priceValidUntil: new Date(Date.now() + SCHEMA_OFFER.saleValidityDays * 24 * 3600 * 1000)
                                    .toISOString()
                                    .split('T')[0],
                            }
                          : {}),
                  };
              })
            : [{ ...baseOffer, price }];

    return {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: buildProductSeoName(product),
        ...(galleryImages.length > 0 && { image: galleryImages }),
        description: buildProductDescription(product, policy),
        sku: product.id,
        productID: product.id,
        ...(product.model_group ? { inProductGroupWithID: product.model_group } : {}),
        ...(product.color_name ? { color: product.color_name } : {}),
        // Sin `brand`: la tienda no declara fabricante en los datos estructurados
        category: categoryName || 'Deportes',
        keywords: [
            product.teams?.name
                ? `camiseta ${teamName}`
                : `${product.brands?.name || ''} ${categoryName || ''}`.trim(),
            `${product.name} Honduras`,
            product.teams?.name
                ? 'camiseta fútbol Honduras'
                : `${product.brands?.name || ''} Honduras`.trim(),
            'comprar Honduras',
        ]
            .filter(Boolean)
            .join(', '),
        offers: offers.length === 1 ? offers[0] : offers,
        seller: {
            '@type': 'Organization',
            name: SITE_CONFIG.name,
            url: SITE_URL,
        },
    };
}

/** Un nivel del breadcrumb: el último (sin href) es la página actual. */
export interface BreadcrumbTrailItem {
    label: string;
    href?: string;
}

/**
 * BreadcrumbList (schema.org) a partir del MISMO trail que se muestra en pantalla,
 * para que Google vea exactamente la jerarquía visible: Inicio › Liga › Equipo › Producto.
 */
export function buildBreadcrumbJsonLd(trail: BreadcrumbTrailItem[], currentPath: string) {
    const base = SITE_URL.replace(/\/$/, '');
    const toAbsolute = (path: string) => (/^https?:\/\//.test(path) ? path : `${base}${path}`);
    const crumbs = [
        { name: 'Inicio', item: base },
        ...trail.map((t) => ({ name: t.label, item: toAbsolute(t.href || currentPath) })),
    ];

    return {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map((c, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: c.name,
            item: c.item,
        })),
    };
}
