import type { Product, SpecialBanner } from '@/lib/types';
import { cutoutUrl } from '@/lib/images/cutout';
import { DEFAULT_FOCAL_POINT, zoomRatio } from '@/lib/images/focalPoint';
import { CATALOG_BASE_PATH, buildCatalogHref, resolveCatalogUrl } from '@/lib/seo/catalogRoutes';

/** Camisas colgadas por colección, como máximo. La fila se desliza; el resto está en la página de la colección. */
export const LOCKERS_PER_ROOM = 18;

export interface LockerShirt {
    id: string;
    team: string;
    model: string;
    logo?: string;
    /** Foto sin fondo, recortada a la prenda. */
    image: string;
    /** Ancho entre alto de la prenda, para reservar su lugar antes de que cargue. */
    ratio?: number;
    href: string;
}

/** Una colección del admin, con sus camisas colgadas. */
export interface LockerRoomScene {
    id: string;
    title: string;
    subtitle: string;
    badge?: string;
    buttonText: string;
    href: string;
    wallImage?: string;
    wallVideo?: string;
    wallPositionMobile: string;
    wallPositionDesktop: string;
    /** Acercamiento de la foto: 1 es la justa para llenar el espacio. */
    wallZoomMobile: number;
    wallZoomDesktop: number;
    logo?: string;
    shirts: LockerShirt[];
}

export function toLockerShirt(product: Product, ratio?: number): LockerShirt {
    return {
        id: product.id,
        team: product.equipo || product.brand_name || '',
        model: product.modelo,
        logo: product.logoEquipo || product.brand_logo || undefined,
        image: cutoutUrl(product.imagen) ?? product.imagen,
        ratio,
        href: `/producto/${product.slug || product.id}`,
    };
}

/** Enlace del banner listo para usar, también si se guardó como "catalogo?liga=…". */
export function bannerHref(banner: Pick<SpecialBanner, 'link_url' | 'slug'>): string {
    const link = banner.link_url?.trim();
    if (!link || (link === '/catalogo' && banner.slug)) return banner.slug ? `/coleccion/${banner.slug}` : '/catalogo';
    const href = /^(https?:|\/)/.test(link) ? link : `/${link}`;
    // "/catalogo?liga=x" redirige a "/ligas/x": mejor ir directo
    const [path, query] = href.split('?');
    return path === CATALOG_BASE_PATH && query ? buildCatalogHref(resolveCatalogUrl(path, new URLSearchParams(query))) : href;
}

export function toLockerScene(banner: Partial<SpecialBanner>, shirts: LockerShirt[]): LockerRoomScene {
    return {
        id: banner.id || 'nuevo',
        title: banner.title || '',
        subtitle: banner.subtitle || '',
        badge: banner.badge_primary_text || undefined,
        buttonText: banner.button_text || 'Ver colección',
        href: bannerHref({ link_url: banner.link_url || '', slug: banner.slug }),
        wallImage: banner.background_image_url || undefined,
        wallVideo: banner.background_video_url || undefined,
        wallPositionMobile: banner.image_position_mobile || DEFAULT_FOCAL_POINT,
        wallPositionDesktop: banner.image_position_desktop || DEFAULT_FOCAL_POINT,
        wallZoomMobile: zoomRatio(banner.image_zoom_mobile),
        wallZoomDesktop: zoomRatio(banner.image_zoom_desktop),
        logo: banner.logo_url || undefined,
        shirts: shirts.slice(0, LOCKERS_PER_ROOM),
    };
}

/** Si no hay ninguna colección activa en el admin. */
export const FALLBACK_HERO: Partial<SpecialBanner> = {
    title: 'Camisas de fútbol',
    subtitle: 'Clubes y selecciones, versión jugador y aficionado, por encargo.',
    button_text: 'Ver catálogo',
    link_url: '/catalogo',
    background_image_url: '/heroes/home.jpg',
};
