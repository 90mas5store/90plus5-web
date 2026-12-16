export interface Category {
    id: string;
    name: string;
    slug: string;
    /** Texto SEO de su página limpia (vacío = automático) */
    seo_description?: string | null;
    icon_url?: string;
    active: boolean;
    order_index: number;
    hero_image_position_desktop?: string;
    hero_image_position_mobile?: string;
}

export interface CategoryFormData {
    name: string;
    slug: string;
    seo_description: string;
    icon_url: string;
    active: boolean;
    order_index: number;
    hero_image_position_desktop: string;
    hero_image_position_mobile: string;
}

