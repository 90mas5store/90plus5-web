import Image from 'next/image';
import Link from 'next/link';
import { Pencil } from 'lucide-react';
import { TEXT_BUTTON } from '@/components/admin/ui/styles';
import { formatLempiras } from '@/lib/accounting/report';
import { getVariantCost } from '@/lib/catalog/variantCost';
import { editProductPath } from '@/lib/config/routes';
import { isWaitingShirts } from '@/lib/orders/pendingShirts';
import { getItemDisplayName, type OrderDetailItem } from './types';

/** Solo mientras el pedido espera camisas: después ya están todas. */
function arrivedLabel({ received_quantity, quantity }: OrderDetailItem, orderStatus: string): string | null {
    const received = received_quantity ?? 0;
    if (!received || !isWaitingShirts(orderStatus)) return null;
    return quantity > 1 ? `Llegaron ${received} de ${quantity}` : 'Ya llegó';
}

/** Número y nombre de la espalda, como hay que pedirlos. */
function printOf(item: OrderDetailItem): string | null {
    const isPlayer = item.personalization_type === 'player';
    if (!isPlayer && item.personalization_type !== 'custom') return null;
    const number = isPlayer ? item.players?.number : item.custom_number;
    const name = isPlayer ? item.players?.name : item.custom_name;
    return [number != null && number !== '' && `#${number}`, name?.toUpperCase()].filter(Boolean).join(' ') || 'Falta el nombre y el número';
}

interface OrderItemRowProps {
    item: OrderDetailItem;
    orderStatus: string;
    onEdit?: () => void;
}

export default function OrderItemRow({ item, orderStatus, onEdit }: OrderItemRowProps) {
    const quantity = Number(item.quantity) || 1;
    const price = Number(item.unit_price) || 0;
    const cost = item.unit_cost ?? getVariantCost(item.product_variants);
    const name = getItemDisplayName(item);
    const print = printOf(item);
    const specs = [
        item.sizes?.label && `Talla ${item.sizes.label}`,
        item.product_variants?.version && `Versión ${item.product_variants.version}`,
        item.patch_id && `Parche ${item.patches?.name ?? ''}`.trim(),
        arrivedLabel(item, orderStatus),
    ].filter(Boolean);
    return (
        <li className="flex gap-3.5 py-4 first:pt-0 last:pb-0">
            <span className="relative flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/[0.04] text-xs text-neutral-500">
                {item.products?.image_url ? <Image src={item.products.image_url} alt="" fill sizes="64px" className="object-cover" /> : 'Sin foto'}
            </span>
            <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3 text-sm font-bold text-white sm:text-base">
                    <h3 className="min-w-0 break-words leading-snug">
                        {item.product_id && item.products ? (
                            <Link href={editProductPath(item.product_id)} className="underline-offset-4 hover:underline">
                                {name}
                            </Link>
                        ) : (
                            name
                        )}
                    </h3>
                    <span className="shrink-0">{formatLempiras(price * quantity)}</span>
                </div>
                {print && <p className="mt-1 text-sm font-black text-white">{print}</p>}
                <p className="mt-1 text-xs leading-relaxed text-neutral-400 sm:text-sm">{specs.join(' · ') || 'Artículo fuera del catálogo'}</p>
                <div className="flex flex-wrap items-center gap-x-3 text-xs text-neutral-400 sm:text-sm">
                    <span>
                        {[
                            quantity > 1 && `${quantity} × ${formatLempiras(price)}`,
                            price === 0 && 'Regalado',
                            cost != null ? `Costo ${formatLempiras(Number(cost))}` : 'Sin costo',
                        ]
                            .filter(Boolean)
                            .join(' · ')}
                    </span>
                    {onEdit && (
                        <button type="button" onClick={onEdit} aria-label={`Cambiar el precio o el costo de ${name}`} className={TEXT_BUTTON}>
                            <Pencil aria-hidden className="h-3.5 w-3.5" />
                            Cambiar
                        </button>
                    )}
                </div>
            </div>
        </li>
    );
}
