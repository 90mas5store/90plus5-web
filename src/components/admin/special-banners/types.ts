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
