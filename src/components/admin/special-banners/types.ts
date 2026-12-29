import { DEFAULT_FOCAL_POINT, ZOOM } from "@/lib/images/focalPoint";

export interface SpecialBanner {
    id: string;
    title: string;
    subtitle: string;
    link_url: string;
    background_image_url: string;
    background_video_url: string;
    logo_url: string;
    decoration_image_url: string;
    badge_primary_text: string;
    /** @deprecated Ya no se muestra en la tienda ni se edita en el admin (columna conservada en BD). */
    badge_secondary_text: string;
    /** @deprecated Ya no se muestra en la tienda ni se edita en el admin (columna conservada en BD). */
    badge_secondary_icon: string;
    button_text: string;
    active: boolean;
    sort_order: number;
    slug?: string;
    product_count?: number;
    image_position_desktop?: string;
    image_position_mobile?: string;
    /** Acercamiento de la foto, en porcentaje. */
    image_zoom_desktop?: number;
    image_zoom_mobile?: number;
}

export function generateSlug(text: string): string {
    return text
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-");
}

/** Una colección nueva, lista para llenar. */
export const newBanner = (sort_order: number): Partial<SpecialBanner> => ({
    title: "",
    subtitle: "",
    slug: "",
    link_url: "",
    background_image_url: "",
    background_video_url: "",
    logo_url: "",
    decoration_image_url: "",
    badge_primary_text: "",
    badge_secondary_text: "",
    badge_secondary_icon: "globe",
    button_text: "Ver Colección",
    active: true,
    sort_order,
    image_position_desktop: DEFAULT_FOCAL_POINT,
    image_position_mobile: DEFAULT_FOCAL_POINT,
    image_zoom_desktop: ZOOM.min,
    image_zoom_mobile: ZOOM.min,
});

export const collectionPath = (slug: string) => `/coleccion/${slug}`;

/** Una dirección que apunta a su propia colección cambia junto con ella; otra se respeta. */
const followsSlug = (link?: string) => !link || link.startsWith(collectionPath(""));

export function withSlug(banner: Partial<SpecialBanner>, slug: string): Partial<SpecialBanner> {
    return { ...banner, slug, link_url: followsSlug(banner.link_url) ? (slug ? collectionPath(slug) : "") : banner.link_url };
}

/** Mientras no se haya guardado, la dirección sale del título. */
export function withTitle(banner: Partial<SpecialBanner>, title: string): Partial<SpecialBanner> {
    const next = { ...banner, title };
    return banner.id && banner.slug ? next : withSlug(next, generateSlug(title));
}

export function copyOf(banner: SpecialBanner, sort_order: number): Partial<SpecialBanner> {
    const { id: _id, product_count: _count, ...rest } = banner;
    const slug = `${banner.slug || generateSlug(banner.title)}-copia`;
    return { ...rest, title: `${banner.title} (copia)`, slug, link_url: collectionPath(slug), active: false, sort_order };
}
