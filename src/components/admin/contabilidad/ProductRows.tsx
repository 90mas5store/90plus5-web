import Link from 'next/link';
import Thumb from '@/components/admin/ui/Thumb';
import { formatLempiras, marginOf, type ProductTotal } from '@/lib/accounting/report';
import { editProductPath } from '@/lib/config/routes';

const ROW = 'flex min-h-16 items-center gap-3 py-2.5';

export default function ProductRows({ products }: { products: ProductTotal[] }) {
    return (
        <ul className="divide-y divide-white/[0.06]">
            {products.map((product) => {
                const content = (
                    <>
                        <Thumb image={product.image} />
                        <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-bold text-white">{product.name}</span>
                            <span className="block truncate text-xs text-neutral-400">
                                {[product.team, product.units === 1 ? '1 vendida' : `${product.units} vendidas`].filter(Boolean).join(' · ')}
                            </span>
                        </span>
                        <span className="shrink-0 text-right">
                            <span className={`block text-sm font-bold tabular-nums ${product.profit === null ? 'text-amber-300' : product.profit < 0 ? 'text-rose-400' : 'text-white'}`}>
                                {product.profit === null ? 'Sin costo' : formatLempiras(product.profit)}
                            </span>
                            {product.profit !== null && <span className="block text-xs text-neutral-400">{marginOf(product.profit, product.revenue)}% de la venta</span>}
                        </span>
                    </>
                );
                return (
                    <li key={product.key}>
                        {product.productId ? (
                            <Link href={editProductPath(product.productId)} className={ROW}>
                                {content}
                            </Link>
                        ) : (
                            <div className={ROW}>{content}</div>
                        )}
                    </li>
                );
            })}
        </ul>
    );
}
