import Link from 'next/link';
import ProductImage from '@/components/ProductImage';
import { INFO_ROUTES } from '@/lib/config/routes';
import { STORE_TIMEZONE } from '@/lib/analytics/timezone';
import type { CustomerOrder } from '@/lib/orders/customerOrders';
import { formatPrice } from '@/lib/products/price';
import { buttonClass } from '@/lib/ui/button';

const formatDate = (iso: string) =>
    new Intl.DateTimeFormat('es-HN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: STORE_TIMEZONE }).format(new Date(iso));

/** Pedidos del cliente, del más nuevo al más viejo. */
export default function OrderHistory({ orders }: { orders: CustomerOrder[] }) {
    return (
        <ul className="mt-6 divide-y divide-white/[0.08] border-y border-white/[0.08]">
            {orders.map((order) => (
                <li key={order.id} className="py-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <h2 className="text-base font-extrabold text-white">{order.status}</h2>
                            <p className="mt-0.5 text-sm text-neutral-400">
                                {formatDate(order.date)} · Pedido <span className="font-mono">{order.code}</span> · L {formatPrice(order.total)}
                            </p>
                        </div>
                        <Link href={`${INFO_ROUTES.tracking}?order=${order.id}`} className={buttonClass('secondary', 'sm', 'shrink-0')}>
                            Ver seguimiento
                        </Link>
                    </div>
                    <ul className="mt-4 space-y-3">
                        {order.items.map((item) => (
                            <li key={item.key} className="flex items-center gap-3.5">
                                <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-black">
                                    <ProductImage src={item.image ?? undefined} alt="" width={64} height={72} className="h-full w-full object-contain" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-bold text-white leading-snug">{item.name}</p>
                                    <p className="text-xs text-neutral-400">{item.detail}</p>
                                    {item.reorderHref && (
                                        <Link href={item.reorderHref} className="inline-flex min-h-8 items-center text-xs font-semibold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white">
                                            Pedir otra
                                        </Link>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                </li>
            ))}
        </ul>
    );
}
