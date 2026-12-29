import { MoreHorizontal } from 'lucide-react';
import IconButton from '@/components/admin/ui/IconButton';
import ListRow from '@/components/admin/ui/ListRow';
import { editProductPath } from '@/lib/config/routes';
import type { CatalogProduct } from '@/lib/products/editor/catalogList';
import { productOwner, productPrice, productState } from './productDetails';

export interface ProductItemsProps {
    products: CatalogProduct[];
    onMore: (product: CatalogProduct) => void;
}

export default function ProductRows({ products, onMore }: ProductItemsProps) {
    return (
        <ul className="divide-y divide-white/[0.06]">
            {products.map((product) => (
                <ListRow
                    key={product.id}
                    href={editProductPath(product.id)}
                    title={product.name}
                    image={product.image}
                    fit="cover"
                    dimmed={!product.active}
                    details={[productState(product), productOwner(product), product.season, product.category]}
                    value={productPrice(product)}
                >
                    <IconButton icon={MoreHorizontal} label={`Más opciones de ${product.name}`} onClick={() => onMore(product)} />
                </ListRow>
            ))}
        </ul>
    );
}
