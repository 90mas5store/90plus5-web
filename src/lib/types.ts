import type { DbPaymentType } from '@/lib/payments/paymentType';

export type ProductVariant = {
  id: string;
  version: string;
  price: number;
  active: boolean;
  original_price?: number;
  active_original_price?: boolean;
}

export interface SiblingColorSummary {
  id: string;
  slug?: string;
  name: string;
  image_url: string;
  color_name?: string | null;
  color_hex?: string | null;
}

export interface Product {
  id: string;
  equipo: string;
  team_id: string;
  modelo: string;
  description?: string | null;
  precio: number;
  imagen: string;
  destacado?: boolean;
  allows_customization?: boolean;
  product_variants?: ProductVariant[];
  logoEquipo?: string;
  category_id?: string;
  league_id?: string;
  league_ids?: string[];
  patch_names?: string[];
  brand_id?: string | null;
  brand_name?: string | null;
  brand_logo?: string | null;
  slug?: string;
  sort_order?: number;
  trending_until?: string | null;
  season?: string;
  gender?: string | null;
  model_group?: string | null;
  color_name?: string | null;
  color_hex?: string | null;
  sibling_colors?: SiblingColorSummary[];
}


export interface Category {
  id: string;
  nombre: string;
  slug: string;
  order: number;
  icon_url?: string;
  hero_image_position_desktop?: string;
  hero_image_position_mobile?: string;
}

export interface League {
  id: string;
  nombre: string;
  slug: string;
  imagen: string;
  category_id?: string;
  active?: boolean;
  show_in_home?: boolean;
  show_on_home?: boolean;
  product_count?: number;
  hero_image_position_desktop?: string;
  hero_image_position_mobile?: string;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  logo_url?: string | null;
  active?: boolean;
  sort_order?: number;
}

export interface Config {
  categorias: Category[];
  ligas: League[];
  marcas: Brand[];
  banners?: { imagen: string; link: string }[];
  [key: string]: unknown;
}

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
  badge_secondary_text: string;
  badge_secondary_icon: string;
  button_text: string;
  active?: boolean;
  sort_order?: number;
  slug?: string;
  product_count?: number;
  image_position_desktop?: string;
  image_position_mobile?: string;
  image_zoom_desktop?: number;
  image_zoom_mobile?: number;
}

export interface ShippingZone {
  id: string;
  department: string;
  municipality: string;
  latitude: number | null;
  longitude: number | null;
  is_active: boolean;
}

export interface CartItem extends Product {
  talla: string;
  cantidad: number;
  version?: string;
  dorsal?: string;
  dorsalNumero?: string;
  dorsalNombre?: string;
  parche?: string | null;
  parches?: string[];
  // UUIDs para Supabase
  variant_id?: string | null;
  size_id?: string | null;
  patch_id?: string | null;
  player_id?: string | null;
}

// ============================================================
// Supabase Raw Response Types (for type-safe query results)
// ============================================================

/** Raw product row as returned by Supabase queries with JOINs */
export interface SupabaseRawProduct {
  id: string;
  name: string;
  slug?: string;
  description?: string;
  image_url: string;
  featured?: boolean;
  allows_customization?: boolean;
  sort_order?: number;
  team_id: string;
  category_id?: string;
  league_id?: string;
  brand_id?: string | null;
  active?: boolean;
  teams?: { id?: string; name: string; logo_url?: string } | { id?: string; name: string; logo_url?: string }[] | null;
  brands?: { id?: string; name: string; slug?: string; logo_url?: string | null } | { id?: string; name: string; slug?: string; logo_url?: string | null }[] | null;
  product_variants?: SupabaseRawVariant[];
  product_leagues?: { league_id: string }[];
  product_images?: { id: string; image_url: string; sort_order: number }[];
  trending_until?: string | null;
  season?: string;
  gender?: string | null;
  model_group?: string | null;
  color_name?: string | null;
  color_hex?: string | null;
}

export interface SupabaseRawVariant {
  id: string;
  version: string;
  price: number;
  active: boolean;
  original_price?: number;
  active_original_price?: boolean;
}

/** Raw order item row from Supabase with JOINs.
 * Note: Supabase may return arrays for single-row relations; use `as unknown as` for cast. */
export interface SupabaseRawOrderItem {
  quantity: number;
  unit_price?: number;
  personalization_type?: string;
  custom_name?: string | null;
  custom_number?: number | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  products?: any;
  product_variants?: any;
  sizes?: any;
  patches?: any;
  players?: any;
}

/** Raw payment row */
export interface SupabaseRawPayment {
  id: string;
  amount: number;
  type: DbPaymentType;
  status: 'pending' | 'succeeded' | 'failed' | 'verified' | 'rejected';
  provider: string;
  method: string;
  notes?: string;
  created_at?: string;
}

/** Raw order row from Supabase */
export interface SupabaseRawOrder {
  id: string;
  created_at: string;
  customer_name: string;
  customer_email: string;
  customer_phone?: string;
  status: string;
  total_amount: number;
  subtotal?: number;
  deposit_amount?: number;
  shipping_department?: string;
  shipping_municipality?: string;
  shipping_address?: string;
  idempotency_key?: string;
  order_items?: SupabaseRawOrderItem[];
  payments?: SupabaseRawPayment[];
}

/** Raw banner row */
export interface SupabaseRawBanner {
  id: string;
  title?: string;
  description?: string;
  image_url?: string;
  video_url?: string;
  link_url?: string;
  button_text?: string;
  show_button?: boolean;
  image_position_desktop?: string;
  image_position_mobile?: string;
}
