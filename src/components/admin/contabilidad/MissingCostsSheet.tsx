import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import Sheet from '@/components/admin/ui/Sheet';
import Thumb from '@/components/admin/ui/Thumb';
import { HINT } from '@/components/admin/ui/styles';
import { toProducts } from '@/lib/accounting/report';
import type { Sale } from '@/lib/accounting/types';
import { editProductPath, orderPath } from '@/lib/config/routes';

/** Una camisa del catálogo se corrige en el producto; un artículo libre, en su pedido. */
function toRows(sales: Sale[]) {
    const missing = sales.map((sale) => ({ ...sale, items: sale.items.filter((item) => item.cost === null) }));
    const catalog = toProducts(missing)
        .filter((product) => product.productId)
        .map((product) => ({ key: product.key, name: product.name, detail: product.team, image: product.image, href: editProductPath(product.productId!) }));
    const loose = missing.flatMap((sale) =>
        sale.items
            .filter((item) => !item.productId)
            .map((item, index) => ({ key: `${sale.id}-${index}`, name: item.name, detail: `Pedido de ${sale.customer}`, image: null, href: orderPath(sale.id) }))
    );
    return [...catalog, ...loose];
}

export default function MissingCostsSheet({ sales, onClose }: { sales: Sale[]; onClose: () => void }) {
    return (
        <Sheet title="Camisas sin costo" onClose={onClose}>
            <p className={`${HINT} px-5 pb-1`}>Tocá una y poné cuánto te cuesta.</p>
            <ul className="min-h-0 flex-1 divide-y divide-white/[0.06] overflow-y-auto overscroll-contain px-5">
                {toRows(sales).map((row) => (
                    <li key={row.key}>
                        <Link href={row.href} className="flex min-h-16 items-center gap-3 py-2.5">
                            <Thumb image={row.image} />
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-bold text-white">{row.name}</span>
                                {row.detail && <span className="block truncate text-xs text-neutral-400">{row.detail}</span>}
                            </span>
                            <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-neutral-500" />
                        </Link>
                    </li>
                ))}
            </ul>
        </Sheet>
    );
}
