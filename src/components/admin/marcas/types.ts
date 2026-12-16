export interface Brand {
    id: string;
    name: string;
    slug: string;
    /** Texto SEO de su página limpia (vacío = automático) */
    seo_description?: string | null;
    logo_url: string | null;
    active: boolean;
    sort_order: number;
}

export interface BrandFormData {
    name: string;
    slug: string;
    seo_description: string;
    logo_url: string;
    active: boolean;
    sort_order: number;
}

