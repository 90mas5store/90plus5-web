"use client";

import { useState } from "react";
import { useCart, type CartItem } from "@/context/CartContext";
import { formatCartSize } from "@/lib/cart/cartItem";
import { fetchVariantSizes, type CartSizeOption } from "@/lib/cart/sizeOptions";
import useToastMessage from "@/hooks/useToastMessage";

/** Talla de la línea con su propio "Cambiar": evita borrar y volver a personalizar. */
export default function CartSizeEditor({ item }: { item: CartItem }) {
    const { updateSize } = useCart();
    const toast = useToastMessage();
    const [options, setOptions] = useState<CartSizeOption[] | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const label = `${item.equipo} ${item.modelo}`;

    const openEditor = async () => {
        if (!item.variant_id || isLoading) return;
        setIsLoading(true);
        try {
            const sizes = await fetchVariantSizes(item.variant_id);
            if (sizes.length > 0) setOptions(sizes);
            else toast.warning("Este artículo ya no tiene tallas disponibles");
        } catch {
            toast.error("No pudimos cargar las tallas. Probá de nuevo.");
        } finally {
            setIsLoading(false);
        }
    };

    if (options) {
        const isListed = options.some((option) => option.id === item.size_id);
        return (
            <label className="flex items-center gap-2 text-xs text-neutral-300">
                <span>Talla</span>
                <select
                    autoFocus
                    aria-label={`Talla de ${label}`}
                    value={isListed ? item.size_id ?? "" : ""}
                    onChange={(event) => {
                        const size = options.find((option) => option.id === event.target.value);
                        if (size) updateSize(item, size);
                        setOptions(null);
                    }}
                    className="h-9 rounded-lg bg-black/40 border border-white/[0.12] px-2 text-base sm:text-xs font-bold text-white outline-none focus:border-white/40"
                >
                    {!isListed && <option value="" disabled>Elegí</option>}
                    {options.map((option) => (
                        <option key={option.id} value={option.id} className="bg-neutral-900">
                            {formatCartSize(item, option.label)}
                        </option>
                    ))}
                </select>
            </label>
        );
    }

    return (
        <p className="flex items-center gap-2 text-xs text-neutral-300">
            <span>Talla {formatCartSize(item)}</span>
            {item.variant_id && (
                <button
                    type="button"
                    onClick={openEditor}
                    disabled={isLoading}
                    aria-label={`Cambiar talla de ${label}`}
                    className="py-2 font-semibold text-white underline underline-offset-2 decoration-white/40 hover:decoration-white disabled:opacity-50"
                >
                    {isLoading ? "Cargando…" : "Cambiar"}
                </button>
            )}
        </p>
    );
}
