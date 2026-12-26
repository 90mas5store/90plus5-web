"use client";

import Link from "next/link";
import { Product } from "@/lib/types";
import ProductCard from "@/components/ui/ProductCard";
import useToastMessage from "@/hooks/useToastMessage";

interface HomeNewArrivalsGridProps {
    products: Product[];
}

export default function HomeNewArrivalsGrid({ products = [] }: HomeNewArrivalsGridProps) {
    const toast = useToastMessage();

    if (!products || products.length === 0) return null;

    // Tomamos hasta 8 novedades
    const displayProducts = products.slice(0, 8);

    return (
        <section aria-label="Novedades y recién agregados" className="py-7 sm:py-12 max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-5 sm:mb-7">
                <div>
                    <h2 className="text-xl sm:text-3xl md:text-4xl font-black text-white tracking-tight">
                        Recién agregados al catálogo
                    </h2>
                    <p className="text-white/80 text-xs sm:text-sm font-medium mt-1">
                        Los últimos modelos que puedes encargar, con nombre, número y parches si los quieres.
                    </p>
                </div>

                <Link
                    href="/catalogo?orden=newest"
                    className="inline-flex items-center text-xs sm:text-sm font-bold text-white hover:text-primary transition-colors py-2 px-3 rounded-control hover:bg-white/5 self-start sm:self-auto"
                >
                    Ver Todas las Novedades →
                </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5 md:gap-6">
                {displayProducts.map((product) => (
                    <ProductCard
                        key={product.id}
                        item={product}
                        onPress={() => toast.loading("Cargando personalización...")}
                    />
                ))}
            </div>
        </section>
    );
}
