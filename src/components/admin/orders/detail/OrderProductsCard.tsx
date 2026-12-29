'use client';

import Link from 'next/link';
import { Pencil } from 'lucide-react';
import { editProductPath } from '@/lib/config/routes';
import { getVariantCost } from '@/lib/catalog/variantCost';
import { isWaitingShirts } from '@/lib/orders/pendingShirts';
import { OrderDetailItem, getItemDisplayName, isCancelledOrder } from './types';

/** Solo mientras el pedido espera camisas: después ya están todas. */
function arrivedLabel(item: OrderDetailItem, orderStatus: string): string | null {
    const received = item.received_quantity ?? 0;
    if (!received || !isWaitingShirts(orderStatus)) return null;
    return item.quantity > 1 ? `Llegaron ${received} de ${item.quantity}` : 'Ya llegó';
}

export interface OrderProductsCardProps {
    orderStatus: string;
    items: OrderDetailItem[];
    subtotal: number;
    onEditItemPrice: (item: OrderDetailItem) => void;
}

export default function OrderProductsCard({
    orderStatus,
    items,
    subtotal,
    onEditItemPrice,
}: OrderProductsCardProps) {
    const cancelled = isCancelledOrder(orderStatus);
    const totalUnits = items.reduce((sum, i) => sum + (Number(i.quantity) || 0), 0);

    return (
        <section className="bg-[#0a0c10]/80 backdrop-blur-xl border border-white/[0.08] rounded-2xl sm:rounded-3xl p-5 sm:p-6 relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent">
            {/* Subheader limpio */}
            <div className="flex items-baseline justify-between gap-3 pb-3.5 border-b border-white/[0.06]">
                <div>
                    <h2 className="text-sm sm:text-base font-extrabold text-white tracking-tight">
                        Productos ({totalUnits})
                    </h2>
                    <p className="text-[11px] text-neutral-500 mt-0.5">
                        Especificaciones de fabricación y precio por unidad
                    </p>
                </div>

                <div className="text-right shrink-0">
                    <span className="text-[11px] text-neutral-500 mr-1.5">Subtotal</span>
                    <span className="text-sm sm:text-base font-black font-mono text-white">
                        L {subtotal.toLocaleString('es-HN')}
                    </span>
                </div>
            </div>

            {/* Filas limpias con divisores (cero cajas ni píldoras anidadas) */}
            <div className="divide-y divide-white/[0.06]">
                {items.map((item) => {
                    const qty = Number(item.quantity) || 1;
                    const unitPrice = Number(item.unit_price) || 0;
                    const lineTotal = Math.round(unitPrice * qty * 100) / 100;
                    const hasPersonalization =
                        item.personalization_type === 'player' || item.personalization_type === 'custom';
                    const dorsalNumber =
                        (item.personalization_type === 'player' ? item.players?.number : item.custom_number) || '#';
                    const dorsalName =
                        (item.personalization_type === 'player' ? item.players?.name : item.custom_name) || 'SIN NOMBRE';

                    const effectiveCost = item.unit_cost ?? getVariantCost(item.product_variants);
                    const specs = [
                        item.sizes?.label ? `Talla ${item.sizes.label}` : null,
                        item.product_variants?.version ? `Versión ${item.product_variants.version}` : null,
                        item.patch_id ? `Parche: ${item.patches?.name || 'Sí'}` : null,
                        effectiveCost != null ? `Costo L ${Number(effectiveCost).toLocaleString('es-HN')}` : null,
                        arrivedLabel(item, orderStatus),
                    ].filter(Boolean);
                    const specsText = specs.length > 0 ? specs.join(' · ') : 'Artículo libre';

                    return (
                        <div key={item.id} className="flex gap-3.5 sm:gap-4 py-4 first:pt-4 last:pb-0">
                            {/* Miniatura */}
                            <div className="w-16 h-20 sm:w-20 sm:h-24 bg-white/[0.04] rounded-xl overflow-hidden shrink-0 relative border border-white/[0.08]">
                                {item.products?.image_url ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                        src={item.products.image_url}
                                        alt=""
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <div className="flex items-center justify-center h-full text-[10px] text-neutral-600">
                                        Sin foto
                                    </div>
                                )}
                                {qty > 1 && (
                                    <span className="absolute bottom-0 inset-x-0 bg-black/75 text-white text-[10px] py-0.5 text-center font-mono font-bold">
                                        x{qty}
                                    </span>
                                )}
                            </div>

                            {/* Contenido */}
                            <div className="flex-1 min-w-0 space-y-2">
                                <div className="space-y-1">
                                    <h3 className="font-extrabold text-white text-sm sm:text-base leading-snug">
                                        {item.product_id && item.products ? (
                                            <Link href={editProductPath(item.product_id)} className="hover:underline underline-offset-4">
                                                {getItemDisplayName(item)}
                                            </Link>
                                        ) : (
                                            getItemDisplayName(item)
                                        )}
                                    </h3>

                                    {/* Ley de proximidad: precio y su control de edición juntos */}
                                    <div className="flex items-center gap-2.5 flex-wrap">
                                        <span className="font-mono font-black text-white text-sm sm:text-base">
                                            L {lineTotal.toLocaleString('es-HN')}
                                        </span>
                                        {qty > 1 && (
                                            <span className="text-[11px] text-neutral-500 font-mono">
                                                (L {unitPrice.toLocaleString('es-HN')} c/u)
                                            </span>
                                        )}
                                        {unitPrice === 0 && (
                                            <span className="text-[11px] font-bold text-amber-400">· Cortesía</span>
                                        )}
                                        {!cancelled && (
                                            <button
                                                type="button"
                                                onClick={() => onEditItemPrice(item)}
                                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-400 hover:text-white active:scale-95 transition-colors"
                                                title="Ajustar precio de venta o costo proveedor"
                                            >
                                                <Pencil className="w-3 h-3" />
                                                <span>Precio / costo</span>
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* Especificaciones en una sola línea tipográfica */}
                                <p className="text-xs text-neutral-400 leading-relaxed">
                                    {specsText}
                                </p>

                                {/* Personalización con acento lateral limpio (sin caja pesada) */}
                                {hasPersonalization && (
                                    <div className="border-l-2 border-primary pl-2.5 py-0.5">
                                        <span className="text-[10px] uppercase font-bold tracking-wider text-primary/80 block">
                                            {item.personalization_type === 'player' ? 'Dorsal Jugador' : 'Personalizado'}
                                        </span>
                                        <span className="text-xs sm:text-sm font-black text-white uppercase tracking-wide">
                                            #{dorsalNumber} · {dorsalName}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
