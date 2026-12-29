import { formatLempiras } from '@/lib/accounting/report';
import { isLive, type CatalogProduct } from '@/lib/products/editor/catalogList';

export const productOwner = ({ team, brand }: CatalogProduct) => team ?? brand ?? 'Sin equipo';

/** Qué tiene de especial ahora: oculto, en vivo o destacado. */
export function productState(product: CatalogProduct): string | null {
    if (!product.active) return 'Oculto';
    if (isLive(product)) return 'En vivo';
    return product.featured ? `Destacado ${product.sortOrder + 1}` : null;
}

export const productPrice = ({ price }: CatalogProduct) => (price > 0 ? formatLempiras(price) : 'Sin precio');
