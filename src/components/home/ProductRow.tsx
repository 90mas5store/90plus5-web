"use client";

import { useRef, type ReactNode } from "react";
import ProductCard from "@/components/ui/ProductCard";
import RowArrows from "@/components/ui/RowArrows";
import { useRowScroll } from "@/hooks/useRowScroll";
import type { Product } from "@/lib/types";

/** Ancho de tarjeta: 2.5 visibles en celular, 3.5 en tablet y 4.75 en PC. La cortada avisa que hay más. */
const CARD_WIDTH = "w-[calc((100%-1.5rem)/2.5)] sm:w-[calc((100%-3rem)/3.5)] lg:w-[calc((100%-4rem)/4.75)]";
const CARD_SIZES = "(max-width: 640px) 40vw, (max-width: 1024px) 28vw, 250px";

interface ProductRowProps {
    label: string;
    /** Título y enlace, en la misma línea que las flechas. */
    header?: ReactNode;
    products: Product[];
    onPress?: (product: Product) => void;
}

/** Fila de camisas que se desplaza: con el dedo en celular, con flechas donde hay mouse. */
export default function ProductRow({ label, header, products, onPress }: ProductRowProps) {
    const listRef = useRef<HTMLUListElement>(null);
    const { edges, move } = useRowScroll(listRef, products.length);

    return (
        <div>
            <div className="mb-2 flex items-center gap-4 sm:mb-4">
                <div className="flex min-w-0 flex-1 items-center justify-between gap-4">{header}</div>
                <RowArrows label={label} edges={edges} onMove={move} />
            </div>
            <ul
                ref={listRef}
                aria-label={label}
                className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:scroll-px-0 sm:gap-4 sm:px-0"
            >
                {products.map((product) => (
                    <li key={product.id} className={`${CARD_WIDTH} shrink-0 snap-start`}>
                        <ProductCard item={product} sizes={CARD_SIZES} onPress={onPress && (() => onPress(product))} />
                    </li>
                ))}
            </ul>
        </div>
    );
}
