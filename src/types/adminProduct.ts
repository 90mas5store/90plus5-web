import type { Rect } from '@/lib/images/photoFrame';

export interface AdminSize {
    id: string;
    label: string;
    category_id: string | null;
    gender: string | null;
    sort_order?: number | null;
    additional_cost?: number;
    active?: boolean;
}

export interface AdminPatch {
    id: string;
    name: string;
    category_id: string | null;
    competition_id?: string | null;
}

export interface AdminVariant {
    id?: string; // UUID from DB (if existing)
    tempId: string; // Internal UI ID
    version: string;
    price: number;
    cost: number;
    active: boolean;
    original_price: number;
    active_original_price: boolean;
    sizeIds: Set<string>;
    /** Ya está en algún pedido: se puede ocultar, pero no borrar. */
    sold?: boolean;
}

/** Foto de la galería mientras se edita. */
export interface DraftImage {
    tempId: string;
    id?: string;
    image_url: string;
    original_url?: string;
    /** Lugar de la foto original dentro del recorte */
    original_placement?: Rect;
    is_cutout?: boolean;
    sort_order: number;
}

export interface AdminPlayer {
    id: string;
    name: string;
    number: number;
    active: boolean;
}

export interface AdminProductFormData {
    name: string;
    description: string;
    slug: string;
    image_url: string;
    team_id: string;
    league_id: string;
    category_id: string;
    brand_id: string;
    gender: string;
    active: boolean;
    featured: boolean;
    allows_customization: boolean;
    sort_order: number;
    season: string;
    model_group: string;
    color_name: string;
    color_hex: string;
}

export interface CatalogItem {
    id: string;
    name: string;
    slug?: string | null;
    league_id?: string | null;
    country?: string | null;
    /** En la papelera: se conserva donde ya estaba puesto, pero no se ofrece. */
    deleted_at?: string | null;
}
