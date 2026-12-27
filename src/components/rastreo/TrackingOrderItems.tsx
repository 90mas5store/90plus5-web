"use client";

import { formatVersionLabel, isStandardVersion } from '@/lib/products/versionLabel';
import ProductImage from "@/components/ProductImage";
import type { TrackingOrderItem } from "./TrackingTypes";

interface TrackingOrderItemsProps {
    items: TrackingOrderItem[];
}

export default function TrackingOrderItems({ items }: TrackingOrderItemsProps) {
    const totalUnits = items.reduce((sum, item) => sum + (item.quantity || 1), 0);

    return (
        <section className="rounded-2xl sm:rounded-3xl bg-[#0a0c10]/85 border border-white/[0.08] p-5 sm:p-6 backdrop-blur-xl relative overflow-hidden">
            {/* Hairline superior */}
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />

            <div className="flex items-baseline justify-between gap-2 pb-3.5 border-b border-white/[0.06]">
                <h3 className="text-sm sm:text-base font-extrabold text-white tracking-tight">
                    Prendas del Pedido
                </h3>
                <span className="text-xs text-white/45 font-mono">
                    {totalUnits} {totalUnits === 1 ? "prenda" : "prendas"}
                </span>
            </div>

            {/* Filas limpias con divisores (cero cajas anidadas ni píldoras por spec) */}
            <div className="divide-y divide-white/[0.06]">
                {items.map((item, idx) => {
                    const specs = [
                        isStandardVersion(item.version) ? null : formatVersionLabel(item.version),
                        item.size ? `Talla ${item.size}` : null,
                        `x${item.quantity || 1}`,
                    ].filter(Boolean);

                    return (
                        <div key={idx} className="flex items-center gap-3.5 py-3.5 first:pt-4 last:pb-0">
                            <div className="w-14 h-16 rounded-xl bg-black/60 border border-white/[0.08] overflow-hidden relative shrink-0 p-1">
                                <ProductImage
                                    src={item.image}
                                    alt={item.product || "Camiseta deportiva"}
                                    width={64}
                                    height={72}
                                    className="w-full h-full object-contain"
                                />
                            </div>

                            <div className="flex-1 min-w-0 space-y-1">
                                {item.team && (
                                    <span className="block text-[11px] font-bold text-primary uppercase tracking-wider truncate">
                                        {item.team}
                                    </span>
                                )}
                                <h4 className="text-xs sm:text-sm font-extrabold text-white leading-snug line-clamp-2">
                                    {item.product || "Camiseta"}
                                </h4>

                                {/* Especificaciones en una línea tipográfica limpia */}
                                <p className="text-[11px] text-white/55 capitalize">
                                    {specs.join(" · ")}
                                </p>

                                {item.personalization && (
                                    <p className="text-[11px] font-bold text-primary uppercase tracking-wide">
                                        Dorsal: {item.personalization}
                                    </p>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
