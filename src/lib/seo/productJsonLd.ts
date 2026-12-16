import { SITE_URL, SITE_CONFIG } from '@/lib/config/site';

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
    categories: { name: string } | null;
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

export function buildProductJsonLd(product: JsonLdProductInput, slug: string) {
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
    ];

    // Descripción enriquecida: usa la del producto o genera una automática dinámica
    const hasJugador = activeVariants.some((v) => v.version?.toLowerCase().includes('jugador'));
    const hasAficionado = activeVariants.some((v) => v.version?.toLowerCase().includes('aficionado'));
    const versionStr =
        hasJugador && hasAficionado
            ? 'versión jugador y aficionado'
            : hasJugador
            ? 'versión jugador'
            : hasAficionado
            ? 'versión aficionado'
            : '';

    const seasonStr = product.season ? `temporada ${product.season}` : '';
    const isBrandProduct = !product.teams?.name && !!product.brands?.name;

    const autoDescription = isBrandProduct
        ? [
              `${product.brands!.name} ${product.name}.`,
              seasonStr ? `${seasonStr}.` : '',
              categoryName ? `Categoría: ${categoryName}.` : '',
              'Envíos a todo Honduras.',
              `Compra en ${SITE_CONFIG.name}.`,
          ]
              .filter(Boolean)
              .join(' ')
        : [
              `Camiseta ${teamName} ${product.name} ${seasonStr}.`.replace(/\s+/g, ' ').trim(),
              versionStr ? `Disponible en ${versionStr}.` : '',
              'Envíos a todo Honduras.',
              `Compra en ${SITE_CONFIG.name}, la tienda de fútbol #1 en Honduras.`,
          ]
              .filter(Boolean)
              .join(' ');

    const enrichedDescription = product.description || autoDescription;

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
                  const versionLabel = v.version?.toLowerCase().includes('jugador')
                      ? 'Versión Jugador'
                      : v.version?.toLowerCase().includes('aficionado')
                      ? 'Versión Aficionado'
                      : v.version;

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

    const fullProductName =
        teamName && teamName !== 'Catálogo' && !product.name.toLowerCase().includes(teamName.toLowerCase())
            ? `${teamName} — ${product.name}`
            : product.name;

    return {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: fullProductName,
        ...(galleryImages.length > 0 && { image: galleryImages }),
        description: enrichedDescription,
        sku: product.id,
        productID: product.id,
        ...(product.model_group ? { inProductGroupWithID: product.model_group } : {}),
        ...(product.color_name ? { color: product.color_name } : {}),
        brand: {
            '@type': 'Brand',
            name: product.brands?.name || product.teams?.name || SITE_CONFIG.name,
        },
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

/** `parent`: página intermedia opcional (p. ej. la del equipo: /camisetas/real-madrid). */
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
