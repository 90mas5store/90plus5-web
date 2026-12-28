import Link from "next/link";
import type { Product } from "@/lib/types";
import ProductRow from "./ProductRow";

interface HomeProductGroupProps {
    title: string;
    products: Product[];
    href: string;
    linkText: string;
}

/** Un grupo de camisas de la portada. Todos usan la misma fila, así las tarjetas miden lo mismo. */
export default function HomeProductGroup({ title, products, href, linkText }: HomeProductGroupProps) {
    if (products.length === 0) return null;
    return (
        <section aria-label={title} className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-7">
            <ProductRow
                label={title}
                products={products}
                header={
                    <>
                        <h2 className="text-xl font-black tracking-tight text-white sm:text-3xl">{title}</h2>
                        <Link
                            href={href}
                            className="inline-flex min-h-11 shrink-0 items-center text-sm font-bold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white"
                        >
                            {linkText}
                        </Link>
                    </>
                }
            />
        </section>
    );
}
