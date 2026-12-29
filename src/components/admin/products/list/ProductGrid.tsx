import Image from 'next/image';
import Link from 'next/link';
import { MoreHorizontal } from 'lucide-react';
import IconButton from '@/components/admin/ui/IconButton';
import { editProductPath } from '@/lib/config/routes';
import { productOwner, productPrice, productState } from './productDetails';
import type { ProductItemsProps } from './ProductRows';

export default function ProductGrid({ products, onMore }: ProductItemsProps) {
    return (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-5 pt-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {products.map((product) => {
                const state = productState(product);
                return (
                    <li key={product.id} className="min-w-0">
                        <Link href={editProductPath(product.id)} className={`block transition-opacity active:opacity-70 ${product.active ? '' : 'opacity-50'}`}>
                            <span className="relative block aspect-[4/5] overflow-hidden rounded-xl bg-white/[0.04]">
                                {product.image && <Image src={product.image} alt="" fill sizes="(max-width: 640px) 45vw, (max-width: 1280px) 25vw, 180px" className="object-cover" />}
                            </span>
                            <span className="mt-2 line-clamp-2 text-sm font-bold leading-5 text-white">{product.name}</span>
                        </Link>
                        <div className="flex items-center">
                            <p className="min-w-0 flex-1 text-xs leading-relaxed text-neutral-400">
                                <span className="block truncate">{[productOwner(product), product.season].filter(Boolean).join(' · ')}</span>
                                <span className="font-bold text-white">{productPrice(product)}</span>
                                {state && ` · ${state}`}
                            </p>
                            <IconButton icon={MoreHorizontal} label={`Más opciones de ${product.name}`} onClick={() => onMore(product)} />
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}
