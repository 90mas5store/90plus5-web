"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ProductCard from "@/components/ui/ProductCard";
import type { Product } from "@/lib/types";

/** Ancho de tarjeta: 2.5 visibles en celular, 3.5 en tablet y 4.75 en PC. La cortada avisa que hay más. */
const CARD_WIDTH = "w-[calc((100%-1.5rem)/2.5)] sm:w-[calc((100%-3rem)/3.5)] lg:w-[calc((100%-4rem)/4.75)]";
const CARD_SIZES = "(max-width: 640px) 40vw, (max-width: 1024px) 28vw, 250px";
const ARROW = "flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.08] text-white transition-colors hover:bg-white/[0.14] disabled:opacity-30";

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
    const [edges, setEdges] = useState({ start: true, end: true });

    const readEdges = useCallback(() => {
        const list = listRef.current;
        if (!list) return;
        const start = list.scrollLeft <= 4;
        const end = list.scrollLeft + list.clientWidth >= list.scrollWidth - 4;
        setEdges((current) => (current.start === start && current.end === end ? current : { start, end }));
    }, []);

    useEffect(() => {
        readEdges();
        window.addEventListener("resize", readEdges);
        return () => window.removeEventListener("resize", readEdges);
    }, [readEdges, products.length]);

    const move = (direction: 1 | -1) => {
        const list = listRef.current;
        const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
        list?.scrollBy({ left: direction * list.clientWidth * 0.8, behavior });
    };

    return (
        <div>
            <div className="mb-2 flex items-center gap-4 sm:mb-4">
                <div className="flex min-w-0 flex-1 items-center justify-between gap-4">{header}</div>
                {!(edges.start && edges.end) && (
                    <div className="hidden gap-2 [@media(hover:hover)]:flex">
                        <button type="button" aria-label={`${label}: anteriores`} disabled={edges.start} onClick={() => move(-1)} className={ARROW}>
                            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                        </button>
                        <button type="button" aria-label={`${label}: siguientes`} disabled={edges.end} onClick={() => move(1)} className={ARROW}>
                            <ChevronRight className="h-5 w-5" aria-hidden="true" />
                        </button>
                    </div>
                )}
            </div>
            <ul
                ref={listRef}
                aria-label={label}
                onScroll={readEdges}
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
