"use client";

import Image from "next/image";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useCart, type CartItem } from "@/context/CartContext";
import { describeCartItem } from "@/lib/cart/cartItem";
import { formatPrice } from "@/lib/products/price";
import CartSizeEditor from "./CartSizeEditor";

const ICON_BUTTON =
    "w-10 h-10 flex items-center justify-center rounded-lg text-neutral-300 hover:text-white hover:bg-white/[0.06] transition-colors disabled:opacity-30 disabled:pointer-events-none";

export default function CartLine({ item }: { item: CartItem }) {
    const { removeItem, updateQty } = useCart();
    const label = `${item.equipo} ${item.modelo}`;
    const details = describeCartItem(item);

    const setQuantity = (quantity: number) =>
        updateQty(item.id, quantity, item.talla, item.version, item.parche ?? undefined, item.dorsalNumero, item.dorsalNombre);
    const remove = () =>
        removeItem(item.id, item.talla, item.version, item.parche ?? undefined, item.dorsalNumero, item.dorsalNombre);

    return (
        <div className="flex gap-4 py-4">
            <div className="relative w-20 h-24 shrink-0 rounded-xl overflow-hidden bg-black border border-white/10">
                <Image src={item.imagen} alt="" fill sizes="80px" className="object-cover" />
            </div>

            <div className="flex-1 min-w-0">
                <h3 className="text-sm font-black text-white leading-tight">{item.equipo}</h3>
                <p className="mt-0.5 text-xs text-neutral-300">{item.modelo}</p>
                {details.length > 0 && <p className="mt-1 text-xs leading-snug text-neutral-400">{details.join(" · ")}</p>}
                <CartSizeEditor item={item} />

                <div className="mt-1 -ml-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center">
                        <button type="button" onClick={() => setQuantity(item.cantidad - 1)} disabled={item.cantidad <= 1} aria-label={`Quitar una unidad de ${label}`} className={ICON_BUTTON}>
                            <Minus className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <span className="w-6 text-center text-sm font-bold text-white tabular-nums" aria-live="polite" aria-label={`Cantidad: ${item.cantidad}`}>
                            {item.cantidad}
                        </span>
                        <button type="button" onClick={() => setQuantity(item.cantidad + 1)} aria-label={`Agregar una unidad de ${label}`} className={ICON_BUTTON}>
                            <Plus className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button type="button" onClick={remove} aria-label={`Eliminar ${label} del carrito`} className={ICON_BUTTON}>
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                    </div>
                    <p className="text-sm font-black text-white tabular-nums">L {formatPrice(item.precio * item.cantidad)}</p>
                </div>
            </div>
        </div>
    );
}
