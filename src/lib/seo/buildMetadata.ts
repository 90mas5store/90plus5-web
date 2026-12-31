import type { Metadata } from "next";
import { SITE_URL, SITE_CONFIG, SOCIAL_LINKS, SEO } from "@/lib/config/site";
import { shareImageUrl } from "@/lib/images/shareImage";

export interface SeoImage {
    url: string;
    alt?: string;
    width?: number;
    height?: number;
}

export interface BuildMetadataInput {
    /** Título de la página SIN la marca: el layout raíz agrega " | 90+5 Store" automáticamente. */
    title: string;
    description: string;
    /** Ruta relativa ("/catalogo?equipo=x") o URL absoluta. Se usa para canonical y og:url. */
    path: string;
    /** Imágenes para compartir. Si no hay, se usa la imagen OG por defecto del sitio. */
    images?: Array<SeoImage | string | null | undefined>;
    type?: "website" | "article";
    /** true para páginas privadas/transaccionales. */
    noIndex?: boolean;
}

/** Título completo con marca, para og:title / twitter:title (no pasan por el template del layout). */
export function withBrand(title: string): string {
    return title.includes(SITE_CONFIG.name) ? title : `${title} | ${SITE_CONFIG.name}`;
}

/** Título de la pestaña y de Google: con la marca si cabe; si no, manda lo que se vende. */
export function fitTitle(title: string): Metadata["title"] {
    return withBrand(title).length <= SEO.titleMaxLength ? title : { absolute: title };
}

/** Convierte una ruta relativa en URL absoluta del sitio. */
export function absoluteUrl(pathOrUrl: string): string {
    if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
    return `${SITE_URL}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

function normalizeImages(images: BuildMetadataInput["images"], fallbackAlt: string): SeoImage[] {
    const list = (images || [])
        .filter((img): img is SeoImage | string => Boolean(img))
        .map((img) => (typeof img === "string" ? { url: img } : img))
        .filter((img) => Boolean(img.url))
        .map((img) => ({ ...img, url: absoluteUrl(shareImageUrl(img.url)), alt: img.alt || fallbackAlt }));

    if (list.length > 0) return list;

    return [
        {
            url: absoluteUrl(SEO.defaultOgImage),
            width: 1200,
            height: 630,
            alt: SEO.defaultOgImageAlt,
        },
    ];
}

/**
 * Metadata completa y consistente para cualquier página pública:
 * título sin marca duplicada, canonical absoluto, Open Graph y Twitter con imagen siempre presente.
 * (En Next.js, un `openGraph` definido en una página REEMPLAZA al del layout, por eso
 * cada página debe declarar su imagen: este helper lo garantiza.)
 */
export function buildMetadata({
    title,
    description,
    path,
    images,
    type = "website",
    noIndex = false,
}: BuildMetadataInput): Metadata {
    const url = absoluteUrl(path);
    const fullTitle = withBrand(title);
    const ogImages = normalizeImages(images, title);

    return {
        title: fitTitle(title),
        description,
        alternates: { canonical: url },
        openGraph: {
            type,
            title: fullTitle,
            description,
            url,
            siteName: SITE_CONFIG.name,
            locale: SITE_CONFIG.locale,
            images: ogImages,
        },
        twitter: {
            card: "summary_large_image",
            title: fullTitle,
            description,
            images: ogImages.map((img) => img.url),
            creator: SOCIAL_LINKS.twitterHandle,
        },
        ...(noIndex ? { robots: { index: false, follow: false } } : {}),
    };
}
