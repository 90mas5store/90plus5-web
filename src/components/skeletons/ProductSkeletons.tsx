'use client';

import { memo } from 'react';

interface ProductGridSkeletonProps {
    count?: number;
    gridCols?: string;
}

/** Mismas medidas que ProductCard: foto 4/5 y los datos debajo. */
function ProductCardSkeleton() {
    return (
        <div className="motion-safe:animate-pulse">
            <div className="aspect-[4/5] rounded-2xl bg-white/[0.06]" />
            <div className="space-y-2 px-0.5 pt-3">
                <div className="h-4 w-2/3 rounded bg-white/10" />
                <div className="h-3 w-1/2 rounded bg-white/[0.06]" />
                <div className="h-4 w-1/3 rounded bg-white/[0.08]" />
            </div>
        </div>
    );
}

function ProductGridSkeletonComponent({
    count = 8,
    gridCols = 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
}: ProductGridSkeletonProps) {
    return (
        <div className={`grid ${gridCols} gap-3 sm:gap-6`}>
            {Array.from({ length: count }).map((_, index) => (
                <div key={index} className="h-full">
                    <ProductCardSkeleton />
                </div>
            ))}
        </div>
    );
}

export const ProductGridSkeleton = memo(ProductGridSkeletonComponent);

// ============================================================
// 🏪 SKELETON DE CATÁLOGO (1:1 con CatalogoContent actual)
// ============================================================

function CatalogPageSkeletonComponent() {
    return (
        <div
            style={{ paddingTop: 'calc(var(--header-height, 4.5rem) + 0.25rem)' }}
            className="min-h-dvh bg-[#07080a] text-white pb-24 relative overflow-hidden"
        >
            {/* Hero compacto idéntico a CatalogHeroPro */}
            <div className="relative w-full border-b border-white/[0.08] bg-gradient-to-b from-[#0c0e14] via-[#07080a] to-[#07080a]">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-2 animate-pulse">
                    <div className="h-3 w-36 bg-primary/20 rounded" />
                    <div className="h-7 sm:h-9 w-64 sm:w-96 bg-white/10 rounded-lg" />
                    <div className="h-3.5 w-72 sm:w-[420px] bg-white/[0.05] rounded" />
                </div>
            </div>

            {/* Barra de control relativa idéntica a CatalogControlBar */}
            <div className="relative border-b border-white/[0.08] py-2.5">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between animate-pulse">
                    <div className="h-4 w-32 bg-white/[0.08] rounded" />
                    <div className="flex items-center gap-2.5">
                        <div className="h-7 w-28 rounded-full bg-white/[0.05] border border-white/10" />
                        <div className="h-7 w-20 rounded-full bg-white/[0.06] border border-white/10" />
                    </div>
                </div>
            </div>

            {/* Grid de productos */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-6 sm:mt-8">
                <ProductGridSkeleton count={8} />
            </div>
        </div>
    );
}

export const CatalogPageSkeleton = memo(CatalogPageSkeletonComponent);

export default ProductGridSkeleton;
