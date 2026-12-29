import { SEO, SITE_CONFIG } from '@/lib/config/site';
import { isShoeProduct } from '@/lib/utils/shoeSizes';
import { formatLeadTime, type OrderPolicy } from '@/lib/config/orderPolicy';

/** Datos mínimos de un producto para redactar su título y descripción. */
export interface ProductCopyInput {
    name: string;
    description?: string | null;
    season?: string | null;
    gender?: string | null;
    color_name?: string | null;
    allows_customization?: boolean;
    teams: { name: string } | null;
    brands: { name: string } | null;
    categories: { name: string; slug?: string | null } | null;
    variants: Array<{ version: string; price: number; active: boolean }> | null;
}

/** Prendas que no son camisas: su nombre ya dice lo que son. */
const OTHER_GARMENT = /gorra|polo|beisbolera|chaqueta|sudadera|hoodie|short|pantal|conjunto|calceta|bal[oó]n/i;
const ALREADY_JERSEY = /camis(a|eta)/i;

const includesText = (text: string, part: string) => text.toLowerCase().includes(part.toLowerCase());

export function formatPrice(value: number): string {
    return `L ${new Intl.NumberFormat('es-HN', { maximumFractionDigits: 0 }).format(value)}`;
}

/** Versiones reales a la venta ("versión jugador y versión aficionado"), o '' si no aplica. */
export function describeVersions(versions: string[]): string {
    const has = (pattern: RegExp) => versions.some((v) => pattern.test(v || ''));
    return [has(/jugador|player/i) && 'versión jugador', has(/aficionado|fan/i) && 'versión aficionado']
        .filter(Boolean)
        .join(' y ');
}

/** "Camisa CD Olimpia Local 2026/27", con los datos del producto y sin repetir palabras. */
export function buildProductSeoName(product: ProductCopyInput): string {
    const name = product.name.replace(/\s*\|\s*/g, ' ').trim();
    const owner = product.teams?.name || product.brands?.name || '';
    const isJersey =
        !isShoeProduct({
            categoryName: product.categories?.name,
            categorySlug: product.categories?.slug,
            productName: product.name,
        }) &&
        !OTHER_GARMENT.test(name) &&
        !ALREADY_JERSEY.test(name);

    return [
        isJersey ? SEO.jerseySingular : '',
        owner && !includesText(name, owner) ? owner : '',
        name,
        isJersey && product.gender === 'woman' && !/femenin/i.test(name) ? 'Femenina' : '',
        product.season && !includesText(name, product.season) ? product.season : '',
        product.color_name && !includesText(name, product.color_name) ? `(${product.color_name})` : '',
    ]
        .filter(Boolean)
        .join(' ');
}

/** Título de la ficha: con "en Honduras" mientras Google no lo vaya a cortar. */
export function buildProductTitle(seoName: string): string {
    const title = `${seoName} ${SEO.geoSuffix}`;
    return title.length <= SEO.titleMaxLength ? title : seoName;
}

/** La descripción que escribió el admin o, si no hay, una redactada con datos reales del producto. */
export function buildProductDescription(product: ProductCopyInput, policy: OrderPolicy): string {
    const written = product.description?.trim();
    if (written) return written;

    const active = (product.variants || []).filter((v) => v.active);
    const prices = active.map((v) => Number(v.price)).filter((p) => Number.isFinite(p) && p > 0);
    const versions = describeVersions(active.map((v) => v.version));

    return [
        `${buildProductSeoName(product)}${versions ? ` en ${versions}` : ''}${
            prices.length ? `, desde ${formatPrice(Math.min(...prices))}` : ''
        }.`,
        `Se encarga en línea y llega en ${formatLeadTime(policy)}, con envíos a todo ${SITE_CONFIG.country}.`,
        product.allows_customization ? 'Podés personalizarla con nombre y número.' : '',
    ]
        .filter(Boolean)
        .join(' ');
}
