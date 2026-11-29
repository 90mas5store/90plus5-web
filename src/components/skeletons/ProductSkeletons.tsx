'use client';

import { motion } from '@/lib/motion';
import { memo } from 'react';

interface ProductGridSkeletonProps {
    count?: number;
    gridCols?: string;
}

function ProductCardSkeleton() {
    return (
        <div className="relative bg-[#0b0c10]/95 rounded-[1.6rem] md:rounded-[1.9rem] overflow-hidden border border-white/[0.08] aspect-[4/5]">
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent pointer-events-none" />

            {/* Fondo shimmer */}
            <div className="absolute inset-0 bg-gradient-to-br from-[#11131a] via-[#0c0e14] to-[#08090c]">
                <motion.div
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.04] to-transparent"
                    animate={{ x: ['-100%', '100%'] }}
                    transition={{ duration: 1.6, repeat: Infinity, ease: 'linear' }}
                />
            </div>

            {/* Escudo / Logo en la posición exacta de ProductCard (top-3.5 left-3.5 w-7 h-7 sm:w-8 sm:h-8) */}
            <div className="absolute top-3.5 left-3.5 z-10">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/[0.07]" />
            </div>

            {/* Contenido inferior coincidiendo con ProductCard (p-3 sm:p-4) */}
            <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4 space-y-1.5">
                <div className="h-4 sm:h-5 bg-white/10 rounded-md w-2/3" />
                <div className="h-3 bg-white/[0.06] rounded w-1/2" />
                <div className="pt-2 flex items-center justify-between gap-2">
                    <div className="h-6 sm:h-7 bg-white/[0.08] rounded-full w-20 border border-white/10" />
                    <div className="h-6 sm:h-7 bg-white/[0.05] rounded-full w-24 sm:hidden" />
                </div>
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
// 🎨 SKELETON DE FICHA DE PRODUCTO (1:1 con ProductoPersonalizar)
// ============================================================

function ProductCustomizationSkeletonComponent() {
    return (
        <div
            style={{ paddingTop: 'calc(var(--header-height, 4.5rem) + 1rem)' }}
            className="min-h-dvh bg-[#07080b] text-white pb-24 px-4 sm:px-6 md:px-8 relative overflow-hidden"
        >
            <div className="max-w-7xl mx-auto relative z-10">
                {/* Barra Volver + Breadcrumb */}
                <div className="mb-3.5 lg:mb-5 flex items-center gap-3">
                    <div className="w-20 h-7 rounded-full bg-white/[0.06] border border-white/10 animate-pulse" />
                    <div className="h-4 w-px bg-white/10" />
                    <div className="w-40 sm:w-56 h-4 rounded bg-white/[0.05] animate-pulse" />
                </div>

                {/* Grid 7 / 5 idéntico a ProductoPersonalizar */}
                <div className="relative grid lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-8 xl:gap-10 items-start">
                    {/* Columna izquierda (7 cols): Riel de miniaturas + Visor protagonista + Sellos */}
                    <div className="relative lg:col-span-7 flex flex-col gap-5">
                        <div className="relative flex flex-col md:flex-row items-start gap-3 sm:gap-3.5">
                            {/* Miniaturas verticales en Desktop */}
                            <div className="hidden md:flex md:flex-col gap-2.5 shrink-0">
                                {[1, 2, 3].map((i) => (
                                    <div
                                        key={i}
                                        className="w-16 h-16 rounded-2xl bg-white/[0.05] border border-white/10 animate-pulse"
                                    />
                                ))}
                            </div>

                            {/* Visor Principal 1:1.05 en móvil y 4:4.5 en PC */}
                            <div className="relative w-full flex-1 aspect-[1/1.05] md:aspect-[4/4.5] max-w-[460px] md:max-w-none md:max-h-[600px] mx-auto rounded-2xl sm:rounded-3xl lg:rounded-[2rem] overflow-hidden border border-white/[0.08] bg-[#0b0c10]/90">
                                <motion.div
                                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.04] to-transparent"
                                    animate={{ x: ['-100%', '100%'] }}
                                    transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
                                />
                            </div>
                        </div>

                        {/* Banda de Sellos + Descripción en PC */}
                        <div className="hidden lg:block space-y-3.5 animate-pulse">
                            <div className="h-20 rounded-2xl bg-white/[0.03] border border-white/[0.07]" />
                            <div className="grid grid-cols-3 gap-3">
                                {[1, 2, 3].map((i) => (
                                    <div
                                        key={i}
                                        className="h-14 rounded-2xl bg-white/[0.03] border border-white/[0.07]"
                                    />
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Columna derecha (5 cols): Ficha Unificada & Configurador */}
                    <div className="relative lg:col-span-5 flex flex-col gap-4 sm:gap-5 p-4 sm:p-6 rounded-2xl sm:rounded-3xl lg:rounded-[2rem] bg-gradient-to-b from-[#13151c]/90 via-[#0e0f14]/90 to-[#090a0d]/90 border border-white/[0.08]">
                        {/* Header unificado (Móvil + PC) */}
                        <div className="flex flex-col gap-3.5 animate-pulse">
                            <div className="flex items-start gap-3.5">
                                <div className="w-12 h-12 lg:w-14 lg:h-14 rounded-full bg-white/10 shrink-0" />
                                <div className="space-y-2 flex-1">
                                    <div className="h-7 lg:h-8 w-44 sm:w-52 bg-white/10 rounded-lg" />
                                    <div className="h-3.5 w-32 bg-white/[0.06] rounded" />
                                </div>
                            </div>
                            <div className="flex items-center justify-between pt-2.5 border-t border-white/[0.07]">
                                <div className="h-8 w-32 bg-white/10 rounded-lg" />
                                <div className="h-6 w-36 bg-white/[0.05] rounded-full" />
                            </div>
                        </div>

                        {/* Opciones (Color / Versión) */}
                        <div className="space-y-2 animate-pulse">
                            <div className="h-3 w-28 bg-white/10 rounded" />
                            <div className="grid grid-cols-2 gap-3">
                                <div className="h-20 bg-white/[0.04] rounded-2xl border border-white/[0.08]" />
                                <div className="h-20 bg-white/[0.04] rounded-2xl border border-white/[0.08]" />
                            </div>
                        </div>

                        {/* Tallas (Matriz simétrica borde a borde) */}
                        <div className="space-y-2.5 animate-pulse">
                            <div className="flex justify-between items-center">
                                <div className="h-3 w-28 bg-white/10 rounded" />
                                <div className="h-6 w-28 bg-white/[0.05] rounded-full border border-white/10" />
                            </div>
                            <div className="grid grid-cols-5 gap-2">
                                {[1, 2, 3, 4, 5].map((i) => (
                                    <div
                                        key={i}
                                        className="h-12 bg-white/[0.04] rounded-xl border border-white/10"
                                    />
                                ))}
                            </div>
                        </div>

                        {/* Fila compacta de Dorsal/Parches */}
                        <div className="h-14 rounded-2xl bg-white/[0.04] border border-white/[0.08] animate-pulse" />

                        {/* CTA + Acciones */}
                        <div className="pt-1 space-y-3 animate-pulse">
                            <div className="h-14 bg-primary/25 rounded-2xl border border-primary/30" />
                            <div className="grid grid-cols-2 gap-2.5">
                                <div className="h-11 bg-white/[0.04] rounded-2xl border border-white/10" />
                                <div className="h-11 bg-emerald-500/10 rounded-2xl border border-emerald-500/20" />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export const ProductCustomizationSkeleton = memo(ProductCustomizationSkeletonComponent);

// ============================================================
// 🏪 SKELETON DE CATÁLOGO (1:1 con CatalogoContent actual)
// ============================================================

function CatalogPageSkeletonComponent() {
    return (
        <main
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
        </main>
    );
}

export const CatalogPageSkeleton = memo(CatalogPageSkeletonComponent);

export default ProductGridSkeleton;
